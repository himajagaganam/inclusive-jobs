import { Router } from 'express';
import { getJob, listJobs } from '../controllers/jobs.js';

const jobsRouter = Router();

jobsRouter.get('/', listJobs);
jobsRouter.get('/:id', getJob);

export default jobsRouter;
