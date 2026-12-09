import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { createAuthRouter } from './routes/auth.js';
import healthRouter from './routes/health.js';
import jobsRouter from './routes/jobs.js';
import { handleError, notFound } from './middleware/errors.js';
import { createAuthService } from './services/auth.js';

export function createApp(authService = createAuthService()) {
  const app = express();
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isSafeInteger(proxyHops) || proxyHops < 0) throw new Error('Invalid TRUST_PROXY_HOPS.');
  app.set('trust proxy', proxyHops);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());
  app.use('/api', healthRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/auth', createAuthRouter(authService));
  app.use(notFound);
  app.use(handleError);
  return app;
}

export default createApp();
