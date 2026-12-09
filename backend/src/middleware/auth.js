import jwt from 'jsonwebtoken';
import { authConfig } from '../config/auth.js';

const tokenClaims = { issuer: 'inclusive-jobs', audience: 'inclusive-jobs-web' };

export function issueSession(response, user) {
  const { secret, ttlSeconds, cookieName, cookieOptions } = authConfig();
  const token = jwt.sign({}, secret, {
    ...tokenClaims, algorithm: 'HS256', subject: String(user.id), expiresIn: ttlSeconds,
  });
  response.cookie(cookieName, token, { ...cookieOptions, maxAge: ttlSeconds * 1000 });
}

export function clearSession(response) {
  const { cookieName, cookieOptions } = authConfig();
  response.clearCookie(cookieName, cookieOptions);
}

export function requireTrustedOrigin(request, response, next) {
  if (!authConfig().origins.has(request.get('origin'))) {
    return response.status(403).json({ error: 'Request origin is not allowed.' });
  }
  if (!request.is('application/json')) {
    return response.status(400).json({ error: 'Send an application/json request.' });
  }
  return next();
}

export function authenticate(authService) {
  return async (request, response, next) => {
    const { cookieName, secret } = authConfig();
    const token = request.cookies[cookieName];
    let subject;
    try {
      const payload = jwt.verify(token, secret, { ...tokenClaims, algorithms: ['HS256'] });
      if (typeof payload !== 'object' || !Number.isInteger(payload.exp)
        || typeof payload.sub !== 'string' || !/^[1-9][0-9]*$/.test(payload.sub)
        || Number(payload.sub) > 2147483647) throw new Error('Invalid claims');
      subject = Number(payload.sub);
    } catch {
      return response.status(401).json({ error: 'Authentication required.' });
    }
    const user = await authService.findUser(subject);
    if (!user || user.accountStatus !== 'active') {
      return response.status(401).json({ error: 'Authentication required.' });
    }
    request.user = user;
    return next();
  };
}

export function requireRoles(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user) return response.status(401).json({ error: 'Authentication required.' });
    if (!allowedRoles.includes(request.user.role)) {
      return response.status(403).json({ error: 'You do not have permission.' });
    }
    return next();
  };
}

export function requireVerifiedOrganization(request, response, next) {
  if (!request.user) return response.status(401).json({ error: 'Authentication required.' });
  if (request.user.organization?.verificationStatus !== 'verified') {
    return response.status(403).json({ error: 'Organization verification is required.' });
  }
  return next();
}
