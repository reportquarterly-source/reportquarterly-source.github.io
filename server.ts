import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { db as sqliteDb, initializeDatabase } from './server/db.ts';
import { initializeSupabaseDatabase, withDatabaseContext } from './server/postgres.ts';
import { apiRouter } from './server/routes.ts';

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

async function startServer() {
  // SQLite is retained as the one-time source for the Supabase backfill.
  initializeDatabase();
  await initializeSupabaseDatabase(sqliteDb);

  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '10mb' }));

  // Mount API routes
  app.use('/api', withDatabaseContext, apiRouter);
  app.use('/api', (error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(error);
    console.error('API request failed:', error);
    return res.status(500).json({ error: 'अनुरोध प्रक्रिया गर्न सकिएन।' });
  });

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
