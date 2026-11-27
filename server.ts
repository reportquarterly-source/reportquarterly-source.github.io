import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './server/app.ts';
import { db as sqliteDb, initializeDatabase } from './server/db.ts';
import { initializeSupabaseDatabase } from './server/postgres.ts';

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

async function startServer() {
  // SQLite is retained as the one-time source for the Supabase backfill.
  initializeDatabase();
  await initializeSupabaseDatabase(sqliteDb);

  const app = createApiApp();

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NVC Quarterly Progress Monitoring System running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
