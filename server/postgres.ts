import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import {
  DEPARTMENTS_SEED,
  LOCAL_LEVELS_SEED,
  MINISTRIES_SEED,
  getLocalLevelKey,
} from '../src/data/nepalMasterData.ts';

const { Pool, types } = pg;
types.setTypeParser(20, (value) => Number(value));
types.setTypeParser(1700, (value) => Number(value));

const connectionString = process.env.SUPABASE_DB_URL;
if (!connectionString) {
  throw new Error('SUPABASE_DB_URL is required to connect to the Supabase database.');
}

const pool = new Pool({ connectionString, max: process.env.VERCEL ? 1 : 10 });
pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

interface DatabaseContext {
  client: pg.PoolClient | null;
}

interface RunResult {
  lastInsertRowid: number;
  changes: number;
}

const contextStorage = new AsyncLocalStorage<DatabaseContext>();

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

function replacePlaceholders(sql: string): string {
  let output = '';
  let placeholder = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (let index = 0; index < sql.length; index += 1) {
    const character = sql[index];
    const nextCharacter = sql[index + 1];

    if (character === "'" && !inDoubleQuote) {
      output += character;
      if (inSingleQuote && nextCharacter === "'") {
        output += nextCharacter;
        index += 1;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }

    if (character === '"' && !inSingleQuote) {
      output += character;
      if (inDoubleQuote && nextCharacter === '"') {
        output += nextCharacter;
        index += 1;
      } else {
        inDoubleQuote = !inDoubleQuote;
      }
      continue;
    }

    if (character === '?' && !inSingleQuote && !inDoubleQuote) {
      placeholder += 1;
      output += `$${placeholder}`;
    } else {
      output += character;
    }
  }

  return output;
}

function toPostgresSql(sql: string, returningId = false): string {
  let query = sql.replace(/datetime\s*\(\s*'now'\s*\)/gi, 'NOW()::text').trim();

  if (/^INSERT\s+OR\s+REPLACE\s+INTO\s+system_settings\b/i.test(query)) {
    query = query.replace(/^INSERT\s+OR\s+REPLACE\s+INTO/i, 'INSERT INTO').replace(/;$/, '');
    query += ' ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = EXCLUDED.updated_at';
  }

  if (
    returningId &&
    /^INSERT\s+INTO\b/i.test(query) &&
    !/^INSERT\s+INTO\s+system_settings\b/i.test(query) &&
    !/\bRETURNING\b/i.test(query)
  ) {
    query = query.replace(/;$/, '') + ' RETURNING id';
  }

  return replacePlaceholders(query);
}

async function query(text: string, values: unknown[] = []) {
  const context = contextStorage.getStore();
  const client = context?.client;
  const queryText = toPostgresSql(text);
  return client
    ? client.query(queryText, values as never[])
    : pool.query(queryText, values as never[]);
}

export const db = {
  prepare(text: string) {
    return {
      get<T = Record<string, unknown>>(...values: unknown[]): Promise<T | undefined> {
        return query(text, values).then((result) => result.rows[0] as T | undefined);
      },
      all<T = Record<string, unknown>>(...values: unknown[]): Promise<T[]> {
        return query(text, values).then((result) => result.rows as T[]);
      },
      async run(...values: unknown[]): Promise<RunResult> {
        const result = await query(toPostgresSql(text, true), values);
        return {
          lastInsertRowid: Number(result.rows[0]?.id ?? 0),
          changes: result.rowCount ?? 0,
        };
      },
    };
  },
  async exec(text: string): Promise<void> {
    const command = text.trim().replace(/;$/, '').toUpperCase();
    const context = contextStorage.getStore();

    if (command === 'BEGIN' || command === 'BEGIN IMMEDIATE' || command === 'BEGIN TRANSACTION') {
      if (!context) throw new Error('Database transactions require a request context.');
      if (context.client) throw new Error('Nested database transactions are not supported.');
      context.client = await pool.connect();
      await context.client.query('BEGIN');
      return;
    }

    if (command === 'COMMIT' || command === 'ROLLBACK') {
      if (!context?.client) throw new Error(`Cannot ${command.toLowerCase()} without an active transaction.`);
      const client = context.client;
      context.client = null;
      try {
        await client.query(command);
      } finally {
        client.release();
      }
      return;
    }

    const client = context?.client;
    if (client) {
      await client.query(text);
    } else {
      await pool.query(text);
    }
  },
};

async function releaseOpenTransaction(context: DatabaseContext, responseEnded: boolean) {
  const client = context.client;
  if (!client) return;
  context.client = null;

  try {
    await client.query('ROLLBACK');
  } catch (error) {
    console.error('Failed to roll back an unfinished database transaction:', error);
  } finally {
    client.release();
    if (responseEnded) {
      console.error('Rolled back an unfinished database transaction after the response ended.');
    }
  }
}

export function withDatabaseContext(_req: Request, res: Response, next: NextFunction) {
  const context: DatabaseContext = { client: null };
  contextStorage.run(context, () => {
    res.once('finish', () => {
      void releaseOpenTransaction(context, true);
    });
    res.once('close', () => {
      void releaseOpenTransaction(context, true);
    });
    next();
  });
}

interface SqliteTable {
  name: string;
  sql: string;
}

interface SqliteForeignKey {
  id: number;
  seq: number;
  table: string;
  from: string;
  to: string | null;
  on_update: string;
  on_delete: string;
}

interface LocalLevelRecord {
  id: number;
  district_id: number;
  type_np: string;
  name_np: string;
  name_en: string;
}

async function syncLocalLevelsByName(client: pg.PoolClient, localLevels: LocalLevelRecord[]) {
  const existingRows = await client.query(
    'SELECT id, district_id, name_np FROM local_levels ORDER BY id'
  );
  const existingByKey = new Map<string, number>();
  for (const localLevel of existingRows.rows) {
    existingByKey.set(
      getLocalLevelKey(Number(localLevel.district_id), String(localLevel.name_np)),
      Number(localLevel.id)
    );
  }

  for (const localLevel of localLevels) {
    const key = getLocalLevelKey(localLevel.district_id, localLevel.name_np);
    const existingId = existingByKey.get(key);
    if (existingId === undefined) {
      const inserted = await client.query(
        `INSERT INTO local_levels (district_id, type_np, name_np, name_en)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [localLevel.district_id, localLevel.type_np, localLevel.name_np, localLevel.name_en]
      );
      existingByKey.set(key, Number(inserted.rows[0].id));
      continue;
    }

    await client.query(
      `UPDATE local_levels
       SET district_id = $1,
           type_np = $2,
           name_np = $3,
           name_en = CASE WHEN name_en = name_np THEN $4 ELSE name_en END
       WHERE id = $5`,
      [localLevel.district_id, localLevel.type_np, localLevel.name_np, localLevel.name_en, existingId]
    );
  }

  if (localLevels.some((localLevel) => !existingByKey.has(getLocalLevelKey(localLevel.district_id, localLevel.name_np)))) {
    throw new Error('Not all local levels from nepalData.js were synchronized to Supabase.');
  }
}

function toPostgresTableSql(sql: string): string {
  return sql
    .replace(/\bid\s+INTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b/gi, 'id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY')
    .replace(/\bid\s+INTEGER\s+PRIMARY\s+KEY\b(?!\s+GENERATED)/gi, 'id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY')
    .replace(/\bBLOB\b/gi, 'BYTEA')
    .replace(/datetime\s*\(\s*'now'\s*\)/gi, 'NOW()::text')
    .replace(/\s+REFERENCES\s+["\w]+\s*\([^)]*\)(?:\s+ON\s+(?:DELETE|UPDATE)\s+(?:SET\s+NULL|SET\s+DEFAULT|NO\s+ACTION|CASCADE|RESTRICT))?/gi, '');
}

function allowedForeignKeyAction(action: string): string {
  const normalized = action.toUpperCase();
  return ['NO ACTION', 'RESTRICT', 'CASCADE', 'SET NULL', 'SET DEFAULT'].includes(normalized)
    ? normalized
    : 'NO ACTION';
}

async function createForeignKeys(client: pg.PoolClient, source: DatabaseSync, tables: SqliteTable[]) {
  for (const { name } of tables) {
    const foreignKeys = source.prepare(`PRAGMA foreign_key_list(${quoteIdentifier(name)})`).all().map((row) => ({
      id: Number(row.id),
      seq: Number(row.seq),
      table: String(row.table),
      from: String(row.from),
      to: row.to === null ? null : String(row.to),
      on_update: String(row.on_update),
      on_delete: String(row.on_delete),
    }));
    const groups = new Map<number, SqliteForeignKey[]>();

    for (const foreignKey of foreignKeys) {
      const group = groups.get(foreignKey.id) ?? [];
      group.push(foreignKey);
      groups.set(foreignKey.id, group);
    }

    for (const [id, group] of groups) {
      group.sort((left, right) => left.seq - right.seq);
      const referencedTable = group[0].table;
      let referencedColumns = group.map((foreignKey) => foreignKey.to).filter((column): column is string => Boolean(column));

      if (referencedColumns.length !== group.length) {
        const primaryKeys = source
          .prepare(`PRAGMA table_info(${quoteIdentifier(referencedTable)})`)
          .all() as Array<{ name: string; pk: number }>;
        referencedColumns = primaryKeys.filter((column) => column.pk > 0).sort((left, right) => left.pk - right.pk).map((column) => column.name);
      }

      if (referencedColumns.length !== group.length) {
        throw new Error(`Could not resolve a referenced key for ${name} foreign key ${id}.`);
      }

      const constraint = `nvc_fk_${name}_${id}`;
      const deleteAction = allowedForeignKeyAction(group[0].on_delete);
      const updateAction = allowedForeignKeyAction(group[0].on_update);
      const sql = `ALTER TABLE ${quoteIdentifier(name)} ADD CONSTRAINT ${quoteIdentifier(constraint)} FOREIGN KEY (${group
        .map((foreignKey) => quoteIdentifier(foreignKey.from))
        .join(', ')}) REFERENCES ${quoteIdentifier(referencedTable)} (${referencedColumns
        .map(quoteIdentifier)
        .join(', ')}) ON DELETE ${deleteAction} ON UPDATE ${updateAction}`;
      await client.query(sql);
    }
  }
}

async function importSqliteRows(client: pg.PoolClient, source: DatabaseSync, tables: SqliteTable[]) {
  for (const { name } of tables) {
    const rows = source.prepare(`SELECT * FROM ${quoteIdentifier(name)}`).all() as Array<Record<string, unknown>>;
    if (rows.length === 0) continue;

    const columns = Object.keys(rows[0]);
    const quotedColumns = columns.map(quoteIdentifier).join(', ');
    const batchSize = 100;

    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const batch = rows.slice(offset, offset + batchSize);
      const values: unknown[] = [];
      const tuples = batch.map((row, rowIndex) => {
        const placeholders = columns.map((column, columnIndex) => {
          values.push(row[column] ?? null);
          return `$${rowIndex * columns.length + columnIndex + 1}`;
        });
        return `(${placeholders.join(', ')})`;
      });

      await client.query(
        `INSERT INTO ${quoteIdentifier(name)} (${quotedColumns}) VALUES ${tuples.join(', ')}`,
        values as never[]
      );
    }
  }
}

export async function migrateFiscalYearWindow(source: DatabaseSync) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208485)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 2');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    const currentFiscalYear = await client.query('SELECT id FROM fiscal_years WHERE code = $1', ['2083/84']);
    if (!currentFiscalYear.rowCount) {
      throw new Error('Cannot remove fiscal year 2082/83 because fiscal year 2083/84 is missing.');
    }

    const oldFiscalYear = await client.query('SELECT id FROM fiscal_years WHERE code = $1', ['2082/83']);
    if (oldFiscalYear.rowCount) {
      const oldId = Number(oldFiscalYear.rows[0].id);
      await client.query(
        `DELETE FROM audit_logs al
         USING submissions s
         JOIN reporting_periods rp ON rp.id = s.reporting_period_id
         WHERE al.entity_type = 'submission'
           AND al.entity_id = s.id::text
           AND rp.fiscal_year_id = $1`,
        [oldId]
      );
      await client.query(
        `DELETE FROM notifications n
         USING submissions s
         JOIN reporting_periods rp ON rp.id = s.reporting_period_id
         WHERE n.link_submission_id = s.id
           AND rp.fiscal_year_id = $1`,
        [oldId]
      );
      await client.query(
        `DELETE FROM submissions
         WHERE reporting_period_id IN (
           SELECT id FROM reporting_periods WHERE fiscal_year_id = $1
         )`,
        [oldId]
      );
      await client.query('DELETE FROM reporting_periods WHERE fiscal_year_id = $1', [oldId]);
      await client.query('DELETE FROM fiscal_years WHERE id = $1', [oldId]);
    }

    const sourceFiscalYear = source
      .prepare('SELECT code, name_np, is_active FROM fiscal_years WHERE code = ?')
      .get('2084/85') as { code: string; name_np: string; is_active: number } | undefined;
    const sourcePeriods = source
      .prepare(
        `SELECT quarter_number, quarter_name_np, quarter_name_en, start_date_bs, end_date_bs,
                deadline_bs, deadline_ad, status
         FROM reporting_periods
         WHERE fiscal_year_id = (SELECT id FROM fiscal_years WHERE code = ?)
         ORDER BY quarter_number`
      )
      .all('2084/85') as Array<{
      quarter_number: number;
      quarter_name_np: string;
      quarter_name_en: string;
      start_date_bs: string;
      end_date_bs: string;
      deadline_bs: string;
      deadline_ad: string;
      status: string;
    }>;
    if (!sourceFiscalYear || sourcePeriods.length !== 4) {
      throw new Error('SQLite must contain all four reporting periods for fiscal year 2084/85 before migration.');
    }

    const targetFiscalYear = await client.query(
      `INSERT INTO fiscal_years (code, name_np, is_active)
       VALUES ($1, $2, $3)
       ON CONFLICT (code) DO UPDATE SET name_np = EXCLUDED.name_np
       RETURNING id`,
      [sourceFiscalYear.code, sourceFiscalYear.name_np, sourceFiscalYear.is_active]
    );
    const targetFiscalYearId = Number(targetFiscalYear.rows[0].id);
    for (const period of sourcePeriods) {
      await client.query(
        `INSERT INTO reporting_periods (
           fiscal_year_id, quarter_number, quarter_name_np, quarter_name_en,
           start_date_bs, end_date_bs, deadline_bs, deadline_ad, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (fiscal_year_id, quarter_number) DO NOTHING`,
        [
          targetFiscalYearId,
          period.quarter_number,
          period.quarter_name_np,
          period.quarter_name_en,
          period.start_date_bs,
          period.end_date_bs,
          period.deadline_bs,
          period.deadline_ad,
          period.status,
        ]
      );
    }

    await client.query('INSERT INTO nvc_migration_state (version) VALUES (2)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateNepalMasterData(source: DatabaseSync) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208483)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 3');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    const ministryTarget = await client.query('SELECT id FROM ministries WHERE id = 4');
    if (!ministryTarget.rowCount) {
      throw new Error('Cannot update ministry names because the combined ministry record is missing.');
    }

    const legacyMinistry = await client.query(
      'SELECT id FROM ministries WHERE id = 5 AND code = $1',
      ['MOLCPA']
    );
    if (legacyMinistry.rowCount) {
      await client.query('UPDATE departments SET ministry_id = 4 WHERE ministry_id = 5');
      await client.query('UPDATE government_offices SET ministry_id = 4 WHERE ministry_id = 5');
      await client.query('UPDATE users SET ministry_id = 4 WHERE ministry_id = 5');
      await client.query('DELETE FROM ministries WHERE id = 5');
    }

    const ministries = source
      .prepare('SELECT id, code, name_np, name_en, govt_level FROM ministries ORDER BY id')
      .all() as Array<{
      id: number;
      code: string;
      name_np: string;
      name_en: string;
      govt_level: string;
    }>;
    const localLevels = source
      .prepare('SELECT id, district_id, type_np, name_np, name_en FROM local_levels ORDER BY id')
      .all() as Array<{
      id: number;
      district_id: number;
      type_np: string;
      name_np: string;
      name_en: string;
    }>;
    if (ministries.length !== MINISTRIES_SEED.length || localLevels.length !== LOCAL_LEVELS_SEED.length) {
      throw new Error('SQLite master data does not match the expected nepalData.js ministry and local-level lists.');
    }

    for (const ministry of ministries) {
      await client.query(
        `INSERT INTO ministries (id, code, name_np, name_en, govt_level)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET
           code = EXCLUDED.code,
           name_np = EXCLUDED.name_np,
           name_en = EXCLUDED.name_en,
           govt_level = EXCLUDED.govt_level`,
        [ministry.id, ministry.code, ministry.name_np, ministry.name_en, ministry.govt_level]
      );
    }

    await syncLocalLevelsByName(client, localLevels);

    for (const tableName of ['ministries', 'local_levels']) {
      await client.query(
        `SELECT setval(
           pg_get_serial_sequence($1, 'id'),
           COALESCE((SELECT MAX(id) FROM ${quoteIdentifier(tableName)}), 1),
           EXISTS (SELECT 1 FROM ${quoteIdentifier(tableName)})
         )`,
        [tableName]
      );
    }

    await client.query('INSERT INTO nvc_migration_state (version) VALUES (3)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateAdditionalNepalLocalLevels(source: DatabaseSync) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208484)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 4');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    const localLevels = source
      .prepare('SELECT id, district_id, type_np, name_np, name_en FROM local_levels ORDER BY id')
      .all()
      .map((row) => {
        if (
          typeof row.type_np !== 'string' ||
          typeof row.name_np !== 'string' ||
          typeof row.name_en !== 'string'
        ) {
          throw new Error('SQLite contains a local level with invalid name data.');
        }
        return {
          id: Number(row.id),
          district_id: Number(row.district_id),
          type_np: row.type_np,
          name_np: row.name_np,
          name_en: row.name_en,
        };
      });
    if (localLevels.length !== LOCAL_LEVELS_SEED.length) {
      throw new Error('SQLite local levels do not match nepalData.js.');
    }

    await syncLocalLevelsByName(client, localLevels);
    await client.query(
      `SELECT setval(
         pg_get_serial_sequence('local_levels', 'id'),
         COALESCE((SELECT MAX(id) FROM local_levels), 1),
         EXISTS (SELECT 1 FROM local_levels)
       )`
    );
    await client.query('INSERT INTO nvc_migration_state (version) VALUES (4)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateMinistryDepartments() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208482)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 5');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    for (const department of DEPARTMENTS_SEED) {
      const existing = await client.query(
        'SELECT id FROM departments WHERE ministry_id = $1 AND name_np = $2 ORDER BY id LIMIT 1',
        [department.ministry_id, department.name_np]
      );
      if (existing.rowCount) {
        await client.query('UPDATE departments SET name_en = $1 WHERE id = $2', [
          department.name_en,
          existing.rows[0].id,
        ]);
      } else {
        await client.query(
          'INSERT INTO departments (ministry_id, name_np, name_en) VALUES ($1, $2, $3)',
          [department.ministry_id, department.name_np, department.name_en]
        );
      }
    }

    await client.query(
      `SELECT setval(
         pg_get_serial_sequence('departments', 'id'),
         COALESCE((SELECT MAX(id) FROM departments), 1),
         EXISTS (SELECT 1 FROM departments)
       )`
    );
    await client.query('INSERT INTO nvc_migration_state (version) VALUES (5)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateRoleLabels() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208481)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 6');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    await client.query("UPDATE roles SET name_np = $1 WHERE code = 'review_officer'", ['सतर्कता केन्द्र अधिकृत']);
    await client.query("UPDATE roles SET name_np = $1 WHERE code = 'viewer_auditor'", ['मूल्याङ्कनकर्ता/परीक्षक']);
    await client.query('INSERT INTO nvc_migration_state (version) VALUES (6)');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateDemoSeedData(source: DatabaseSync) {
  const seedOfficeCodes = (source
    .prepare('SELECT office_code FROM government_offices ORDER BY id')
    .all() as Array<{ office_code: string }>)
    .map(({ office_code }) => office_code)
    .filter((code) => {
      const match = /^NVC-(?:FED|PRV|LOC)-(\d{3})$/.exec(code);
      return Boolean(match && Number(match[1]) >= 1 && Number(match[1]) <= 42);
    });
  const seedOfficeNumbers = new Set(seedOfficeCodes.map((code) => Number(code.slice(-3))));
  if (seedOfficeCodes.length !== 42 || seedOfficeNumbers.size !== 42) {
    throw new Error('The local database does not contain the expected 42 demo office markers.');
  }

  const seedNotifications = source
    .prepare('SELECT title_np, title_en, message_np, message_en, type FROM notifications')
    .all() as Array<{ title_np: string; title_en: string; message_np: string; message_en: string; type: string }>;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(208486)');

    const applied = await client.query('SELECT version FROM nvc_migration_state WHERE version = 7');
    if (applied.rowCount) {
      await client.query('COMMIT');
      return;
    }

    const offices = await client.query(
      'SELECT id FROM government_offices WHERE office_code = ANY($1::text[]) FOR UPDATE',
      [seedOfficeCodes]
    );
    const officeIds = offices.rows.map((row) => Number(row.id));
    if (officeIds.length !== seedOfficeCodes.length) {
      throw new Error('The Supabase database does not contain all expected demo offices.');
    }

    const submissions = await client.query(
      'SELECT id FROM submissions WHERE office_id = ANY($1::int[]) FOR UPDATE',
      [officeIds]
    );
    const submissionIds = submissions.rows.map((row) => Number(row.id));
    const submissionIdTexts = submissionIds.map(String);
    const feedbacks = submissionIds.length
      ? await client.query('SELECT id FROM feedbacks WHERE submission_id = ANY($1::int[])', [submissionIds])
      : { rows: [] };
    const feedbackIds = feedbacks.rows.map((row) => Number(row.id));
    const attachments = submissionIds.length
      ? await client.query('SELECT id FROM submission_attachments WHERE submission_id = ANY($1::int[])', [submissionIds])
      : { rows: [] };
    const attachmentIds = attachments.rows.map((row) => Number(row.id));

    const demoUsers = await client.query(
      `SELECT DISTINCT ou.user_id
       FROM office_users ou
       JOIN user_roles ur ON ur.user_id = ou.user_id
       JOIN roles r ON r.id = ur.role_id
       WHERE ou.office_id = ANY($1::int[])
         AND r.code = 'office_user'
         AND NOT EXISTS (
           SELECT 1 FROM office_users other
           WHERE other.user_id = ou.user_id AND other.office_id <> ALL($1::int[])
         )
         AND NOT EXISTS (
           SELECT 1 FROM user_roles other_role
           JOIN roles other_role_name ON other_role_name.id = other_role.role_id
           WHERE other_role.user_id = ou.user_id AND other_role_name.code <> 'office_user'
         )
         AND NOT EXISTS (
           SELECT 1 FROM submissions s
           WHERE s.office_id <> ALL($1::int[])
             AND (s.submitted_by = ou.user_id OR s.reviewed_by = ou.user_id)
         )
         AND NOT EXISTS (
           SELECT 1 FROM feedbacks f
           JOIN submissions s ON s.id = f.submission_id
           WHERE s.office_id <> ALL($1::int[]) AND f.author_id = ou.user_id
         )
         AND NOT EXISTS (
           SELECT 1 FROM feedback_replies fr
           JOIN feedbacks f ON f.id = fr.feedback_id
           JOIN submissions s ON s.id = f.submission_id
           WHERE s.office_id <> ALL($1::int[]) AND fr.user_id = ou.user_id
         )
         AND NOT EXISTS (
           SELECT 1 FROM reviews rv
           JOIN submissions s ON s.id = rv.submission_id
           WHERE s.office_id <> ALL($1::int[]) AND rv.reviewer_id = ou.user_id
         )
         AND NOT EXISTS (
           SELECT 1 FROM submission_attachments sa
           JOIN submissions s ON s.id = sa.submission_id
           WHERE s.office_id <> ALL($1::int[]) AND sa.uploaded_by = ou.user_id
         )
         AND NOT EXISTS (
           SELECT 1 FROM submission_status_history sh
           JOIN submissions s ON s.id = sh.submission_id
           WHERE s.office_id <> ALL($1::int[]) AND sh.changed_by = ou.user_id
         )`,
      [officeIds]
    );
    const demoUserIds = demoUsers.rows.map((row) => Number(row.user_id));
    const demoUserIdTexts = demoUserIds.map(String);

    await client.query(
      `DELETE FROM notifications
       WHERE office_id = ANY($1::int[])
          OR link_submission_id = ANY($2::int[])
          OR user_id = ANY($3::int[])`,
      [officeIds, submissionIds, demoUserIds]
    );
    for (const notification of seedNotifications) {
      await client.query(
        `DELETE FROM notifications
         WHERE title_np = $1 AND title_en = $2 AND message_np = $3 AND message_en = $4 AND type = $5`,
        [
          notification.title_np,
          notification.title_en,
          notification.message_np,
          notification.message_en,
          notification.type,
        ]
      );
    }

    await client.query(
      `DELETE FROM audit_logs
       WHERE user_id = ANY($1::int[])
          OR (entity_type = 'submission' AND entity_id = ANY($2::text[]))
          OR (entity_type = 'feedback' AND entity_id = ANY($3::text[]))
          OR (entity_type = 'attachment' AND entity_id = ANY($4::text[]))
          OR (entity_type = 'government_office' AND entity_id = ANY($5::text[]))
          OR (entity_type = 'user' AND entity_id = ANY($6::text[]))`,
      [demoUserIds, submissionIdTexts, feedbackIds.map(String), attachmentIds.map(String), officeIds.map(String), demoUserIdTexts]
    );
    await client.query('DELETE FROM submissions WHERE office_id = ANY($1::int[])', [officeIds]);
    await client.query('DELETE FROM government_offices WHERE id = ANY($1::int[])', [officeIds]);
    if (demoUserIds.length) {
      await client.query('DELETE FROM users WHERE id = ANY($1::int[])', [demoUserIds]);
    }

    const remaining = await client.query(
      `SELECT
         (SELECT COUNT(*)::int FROM government_offices WHERE office_code = ANY($1::text[])) AS offices,
         (SELECT COUNT(*)::int FROM submissions WHERE office_id = ANY($2::int[])) AS submissions`,
      [seedOfficeCodes, officeIds]
    );
    if (remaining.rows[0].offices !== 0 || remaining.rows[0].submissions !== 0) {
      throw new Error('Demo seed cleanup did not remove all targeted offices and submissions.');
    }

    await client.query('INSERT INTO nvc_migration_state (version) VALUES (7)');
    await client.query('COMMIT');
    console.log(
      `Removed ${officeIds.length} demo offices, ${submissionIds.length} demo submissions, and ${demoUserIds.length} linked office-user accounts.`
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function enableRowLevelSecurity(executor: { query: (text: string) => Promise<unknown> }, tableNames: string[]) {
  for (const tableName of tableNames) {
    await executor.query(`ALTER TABLE ${quoteIdentifier(tableName)} ENABLE ROW LEVEL SECURITY`);
  }
}

export async function initializeSupabaseDatabase(source: DatabaseSync) {
  const tables = source
    .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid")
    .all()
    .map((row) => {
      if (typeof row.name !== 'string' || typeof row.sql !== 'string') {
        throw new Error('SQLite contains a table without a valid schema definition.');
      }
      return { name: row.name, sql: row.sql };
    });
  const indexes = source
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY rowid")
    .all() as Array<{ sql: string }>;
  const migrationState = await pool.query(
    "SELECT to_regclass('public.nvc_migration_state') AS relation"
  );

  if (migrationState.rows[0]?.relation) {
    const migration = await pool.query('SELECT version FROM nvc_migration_state WHERE version = 1');
    if (migration.rowCount) {
      await pool.query('ALTER TABLE submission_attachments ADD COLUMN IF NOT EXISTS file_data BYTEA');
      await migrateFiscalYearWindow(source);
      await migrateNepalMasterData(source);
      await migrateAdditionalNepalLocalLevels(source);
      await migrateMinistryDepartments();
      await migrateRoleLabels();
      await migrateDemoSeedData(source);
      await enableRowLevelSecurity(pool, [
        ...tables.map(({ name }) => name),
        'nvc_migration_state',
      ]);
      return;
    }
    throw new Error('Supabase has an incomplete NVC migration; refusing to alter existing data automatically.');
  }

  const existingTables = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
  );
  const existingNames = new Set(existingTables.rows.map((row) => String(row.table_name)));
  const conflictingTables = tables.map((table) => table.name).filter((name) => existingNames.has(name));
  if (conflictingTables.length > 0) {
    throw new Error(
      `Supabase already contains NVC tables without a migration marker (${conflictingTables.join(', ')}); refusing to overwrite data.`
    );
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const { sql } of tables) {
      await client.query(toPostgresTableSql(sql));
    }
    await client.query('ALTER TABLE submission_attachments ADD COLUMN IF NOT EXISTS file_data BYTEA');

    for (const { sql } of indexes) {
      await client.query(sql);
    }

    await importSqliteRows(client, source, tables);
    await createForeignKeys(client, source, tables);

    const identityTables = tables
      .filter(({ sql }) => /\bid\s+INTEGER\s+PRIMARY KEY(?:\s+AUTOINCREMENT)?\b/i.test(sql))
      .map(({ name }) => name);
    for (const table of identityTables) {
      await client.query(
        `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM ${quoteIdentifier(table)}`,
        [table]
      );
    }

    await client.query(`
      CREATE TABLE nvc_migration_state (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL DEFAULT (NOW()::text)
      )
    `);
    await client.query('INSERT INTO nvc_migration_state (version) VALUES (1), (2), (3), (4), (5), (6)');
    await enableRowLevelSecurity(client, [...tables.map(({ name }) => name), 'nvc_migration_state']);
    await client.query('COMMIT');
    console.log(`Migrated ${tables.length} SQLite tables to Supabase PostgreSQL.`);
    await migrateDemoSeedData(source);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function exportSupabaseBackup() {
  const tableNames = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       AND table_name <> 'nvc_migration_state'
     ORDER BY table_name`
  );
  const tables: Record<string, unknown[]> = {};

  for (const { table_name: tableName } of tableNames.rows) {
    const result = await pool.query(`SELECT * FROM ${quoteIdentifier(String(tableName))}`);
    tables[String(tableName)] = result.rows;
  }

  return {
    format: 'nvc-monitoring-json-v1',
    exported_at: new Date().toISOString(),
    tables,
  };
}
