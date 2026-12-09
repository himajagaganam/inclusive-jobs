import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import { createJobControllers } from '../controllers/jobs.js';

export default function createJobsRouter(service) {
  const router = Router();
  const { listJobs, getJob } = createJobControllers(service);
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-cache');
    next();
  });
  router.use(rateLimit({windowMs:60000,limit:120,standardHeaders:'draft-8',legacyHeaders:false,
    message:{error:'Too many attempts. Please try again later.'}}));
  router.get('/', listJobs);
  router.get('/:id', getJob);
  return router;
}
