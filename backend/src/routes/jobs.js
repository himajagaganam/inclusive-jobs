import { Router } from 'express';
import { createJobControllers } from '../controllers/jobs.js';

export default function createJobsRouter(service) {
  const router = Router();
  const { listJobs, getJob } = createJobControllers(service);
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-cache');
    next();
  });
  router.get('/', listJobs);
  router.get('/:id', getJob);
  return router;
}
