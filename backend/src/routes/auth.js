import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authControllers } from '../controllers/auth.js';
import { authenticate, requireRoles, requireTrustedOrigin, requireVerifiedOrganization } from '../middleware/auth.js';
import { roles } from '../utils/auth-validation.js';

export function createAuthRouter(service) {
  const router = Router();
  const controllers = authControllers(service);
  const authenticated = authenticate(service);
  const limitOptions = {
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' },
  };

  router.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });
  router.post('/register', requireTrustedOrigin, rateLimit({ ...limitOptions, limit: 20 }), controllers.register);
  router.post('/login', requireTrustedOrigin, rateLimit({ ...limitOptions, limit: 10, skipSuccessfulRequests: true }), controllers.login);
  router.get('/me', authenticated, controllers.me);
  router.post('/logout', requireTrustedOrigin, controllers.logout);

  for (const role of roles) {
    router.get(`/access/${role}`, authenticated, requireRoles(role), (_request, response) => {
      response.json({ allowed: true });
    });
  }
  router.get('/organization-access', authenticated, requireRoles('employer', 'ngo'), requireVerifiedOrganization,
    (_request, response) => response.json({ allowed: true }));
  return router;
}
