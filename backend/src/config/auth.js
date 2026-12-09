let configuration;

export function authConfig() {
  if (configuration) return configuration;

  const secret = process.env.JWT_SECRET ?? '';
  const production = process.env.NODE_ENV === 'production';
  const ttlSeconds = Number(process.env.JWT_TTL_SECONDS ?? 3600);
  const origins = (process.env.AUTH_TRUSTED_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean);
  if (Buffer.byteLength(secret) < 32 || !Number.isInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 86400) {
    throw new Error('Set a strong JWT secret and a token lifetime of 60–86400 seconds.');
  }
  if (!origins.length || origins.some(value => {
    try {
      const url = new URL(value);
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      const allowedProtocol = url.protocol === 'https:' || (!production && local && url.protocol === 'http:');
      return url.origin !== value || !allowedProtocol;
    } catch {
      return true;
    }
  })) {
    throw new Error('Set AUTH_TRUSTED_ORIGINS to exact application origins.');
  }

  configuration = {
    secret,
    ttlSeconds,
    origins: new Set(origins),
    cookieName: production ? '__Host-inclusive_jobs_session' : 'inclusive_jobs_session',
    cookieOptions: { httpOnly: true, secure: production, sameSite: 'lax', path: '/' },
  };
  return configuration;
}
