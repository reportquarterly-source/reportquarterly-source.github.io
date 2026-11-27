import express, { type NextFunction, type Request, type Response } from 'express';
import { withDatabaseContext } from './postgres.ts';
import { apiRouter } from './routes.ts';

export function createApiApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '10mb' }));
  app.use('/api', withDatabaseContext, apiRouter);
  app.use('/api', (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    console.error('API request failed:', error);
    return res.status(500).json({ error: 'अनुरोध प्रक्रिया गर्न सकिएन।' });
  });
  return app;
}
