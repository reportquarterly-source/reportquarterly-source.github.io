import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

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
    await client.query('INSERT INTO nvc_migration_state (version) VALUES (1)');
    await enableRowLevelSecurity(client, [...tables.map(({ name }) => name), 'nvc_migration_state']);
    await client.query('COMMIT');
    console.log(`Migrated ${tables.length} SQLite tables to Supabase PostgreSQL.`);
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
