import { Router } from 'express';
import { query } from '../config/db.js';

const healthRouter = Router();

healthRouter.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});

healthRouter.get('/health/db', async (_request, response) => {
  try {
    await query('SELECT 1');
    response.json({ status: 'ok' });
  } catch {
    response.status(503).json({ status: 'unavailable' });
  }
});

export default healthRouter;
