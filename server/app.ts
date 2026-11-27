import express, { type NextFunction, type Request, type Response } from 'express';
import { withDatabaseContext } from './postgres.ts';
import { apiRouter } from './routes.ts';

export function createApiApp() {
  const app = express();
  const allowedOrigins = new Set(
    (process.env.CORS_ALLOWED_ORIGINS ?? 'https://reportquarterly-source.github.io')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  app.set('trust proxy', true);
  app.use((req, res, next) => {
    const origin = req.get('Origin');
    const allowed = Boolean(origin && allowedOrigins.has(origin));

    if (allowed && origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      return res.sendStatus(allowed ? 204 : 403);
    }
    return next();
  });
  app.use(express.json({ limit: '10mb' }));
  app.use('/api', withDatabaseContext, apiRouter);
  app.use('/api', (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    console.error('API request failed:', error);
    return res.status(500).json({ error: 'अनुरोध प्रक्रिया गर्न सकिएन।' });
  });
  return app;
}
