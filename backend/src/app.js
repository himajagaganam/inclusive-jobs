import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { createWhatsAppPreview, createWhatsAppWebhook } from './routes/whatsapp.js';
import { createAuthRouter } from './routes/auth.js';
import healthRouter from './routes/health.js';
import createJobsRouter from './routes/jobs.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createRecruitmentRouter } from './routes/recruitment.js';
import { createRecruitmentService } from './services/recruitment.js';
import { createDashboardService } from './services/dashboard.js';
import { handleError, notFound } from './middleware/errors.js';
import { createAuthService } from './services/auth.js';

export function createApp(authService = createAuthService(), dashboardService = createDashboardService(), publicJobs,
  recruitmentService = createRecruitmentService(), messaging = {}) {
  const app = express();
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isSafeInteger(proxyHops) || proxyHops < 0) throw new Error('Invalid TRUST_PROXY_HOPS.');
  app.set('trust proxy', proxyHops);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/api/webhooks/whatsapp', createWhatsAppWebhook(messaging));
  app.use(express.json({ limit: '48kb' }));
  app.use(cookieParser());
  app.use('/api/whatsapp/preview', createWhatsAppPreview(messaging));
  app.use('/api', healthRouter);
  app.use('/api', createRecruitmentRouter(authService, recruitmentService));
  app.use('/api/jobs', createJobsRouter(publicJobs));
  app.use('/api/auth', createAuthRouter(authService));
  const dashboardRouter = createDashboardRouter(authService, dashboardService);
  app.use('/api', (request, response, next) => {
    // Scope private authentication so unknown public paths still return 404.
    if (/^\/(?:employer|seeker|ngo|admin|notifications)(?:\/|$)/.test(request.path)) return dashboardRouter(request, response, next);
    return next();
  });
  app.use(notFound);
  app.use(handleError);
  return app;
}

export default createApp();
