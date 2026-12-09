import { Router } from 'express';
import { authenticate, requireRoles, requireTrustedOrigin } from '../middleware/auth.js';
import { check } from '../utils/dashboard-validation.js';

function id(value) {
  check(typeof value === 'string' && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 2147483647, 'Invalid identifier.');
  return Number(value);
}

const respond = (work, status = 200) => async (request, response) => {
  const data = await work(request);
  if (status === 204) response.status(status).end();
  else response.status(status).json(data);
};

export function createDashboardRouter(auth, service) {
  const router = Router();
  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });
  router.use(authenticate(auth));
  router.use((request, response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next();
    return requireTrustedOrigin(request, response, next);
  });

  const provider = Router();
  provider.use(requireRoles('employer', 'ngo'));
  provider.get('/jobs', respond(request => service.jobs.overview(request.user.id)));
  provider.get('/jobs/:id', respond(async request => ({ job: await service.jobs.detail(request.user.id, id(request.params.id)) })));
  provider.post('/jobs', respond(async request => ({ job: await service.jobs.save(request.user.id, null, request.body) }), 201));
  provider.patch('/jobs/:id', respond(async request => ({ job: await service.jobs.save(request.user.id, id(request.params.id), request.body) })));
  for (const action of ['publish', 'pause', 'reopen', 'close']) {
    provider.post(`/jobs/:id/${action}`, respond(async request => ({
      job: await service.jobs.transition(request.user.id, id(request.params.id), action),
    })));
  }
  provider.put('/profile', respond(async request => ({
    provider: await service.changeProvider(request.user.id, request.user.role, request.body),
  })));
  provider.get('/facilities', respond(async () => ({ facilities: await service.facilities() })));
  router.use('/employer', provider);

  const seeker = Router();
  seeker.use(requireRoles('seeker'));
  seeker.get('/profile', respond(async request => ({ profile: await service.profile(request.user.id) })));
  seeker.put('/profile', respond(async request => ({ profile: await service.saveProfile(request.user.id, request.body) })));
  seeker.get('/saved-jobs', respond(async request => ({ jobs: await service.saved(request.user.id) })));
  seeker.put('/saved-jobs/:id', respond(request => service.saveJob(request.user.id, id(request.params.id), true), 204));
  seeker.delete('/saved-jobs/:id', respond(request => service.saveJob(request.user.id, id(request.params.id), false), 204));
  router.use('/seeker', seeker);

  const admin = Router();
  admin.use(requireRoles('admin'));
  admin.get('/overview', respond(() => service.adminOverview()));
  admin.post('/providers/:id/verification', respond(request => service.verifyProvider(request.user.id, id(request.params.id), request.body), 204));
  admin.post('/jobs/:id/review', respond(request => service.reviewJob(request.user.id, id(request.params.id), request.body), 204));
  admin.post('/users/:id/status', respond(request => service.changeAccount(request.user.id, id(request.params.id), request.body), 204));
  router.use('/admin', admin);

  return router;
}
