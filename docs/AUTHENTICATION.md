# Authentication and authorization

Authentication identifies the signed-in user. Authorization decides what that user can access. InclusiveJobs reads the account and its current role from PostgreSQL for every protected request. An organization verification check uses the current verification status from that same account lookup.

## Registration and login

1. The React form sends JSON to the same-origin API. Express checks that the browser's Origin exactly matches a configured trusted origin.
2. Registration validates the input, normalizes the email and hashes the password with bcrypt at cost 12. A database transaction creates the user and its seeker profile or organization together. PostgreSQL resolves duplicate emails through its unique constraint. New organizations start unverified.
3. Login looks up the account, checks the bcrypt hash and requires an active status. A wrong password, an unknown email and a disabled account share a generic credential error. Failed login attempts are limited by source IP.
4. After either success, Express sends a signed JWT in a cookie and returns safe user fields. The JWT carries the account ID and expiry with an issuer and audience. The API accepts HS256 tokens with the expected claims.
5. React calls `GET /api/auth/me` after a page refresh. The browser sends the cookie automatically. Express verifies the JWT and reloads the user's current status and role before responding.

Hashing is one-way. Encryption is reversible with a key. bcrypt adds a random salt and performs deliberately expensive work so guessing passwords is more costly. Registration requires at least 12 characters with a letter and a number or symbol, up to bcrypt's 72-byte UTF-8 limit. JWT signing detects tampering. The contents of a JWT remain readable, so this token carries no password, email or role.

## Cookies, CSRF and logout

The session cookie is HTTP-only and SameSite Lax. Production also requires HTTPS and uses a Secure, host-only cookie with a `__Host-` prefix. JavaScript receives the safe user record and never stores the token in web storage. Authentication responses use `Cache-Control: no-store`.

Browsers can automatically attach cookies to requests. CSRF is an attempt to make a signed-in browser send an unwanted request. Registration, login and logout require an exact trusted Origin and JSON content type. Requests with a missing or untrusted Origin are rejected. Keep this check on future cookie-authenticated write routes. The frontend and API are intended to share an origin, using the Vite proxy during development and an HTTPS reverse proxy in production.

Logout clears the browser cookie with matching attributes. A copied token can still be accepted until it expires if the account remains active. The default lifetime is one hour. Stage 3 has no refresh tokens or server-side token revocation. Login rate limiting uses in-process counters, so they reset when the process restarts and are local to one instance.

## Roles

Public registration accepts seeker, employer and NGO accounts. Admin permission exists in middleware and the frontend has an admin placeholder. Stage 3 creates no live administrator account. Only the authenticated account's own identity is returned by `/me`. The starter access endpoints demonstrate role and organization verification checks without returning private records.

## Environment

- `JWT_SECRET` must be unique to the environment. Generate at least 32 random bytes, such as the output of `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`. Run secret generation in a private terminal and store the result in `backend/.env` locally or in the deployment secret settings.
- `JWT_TTL_SECONDS` defaults to 3600 and accepts 60 to 86400.
- `AUTH_TRUSTED_ORIGINS` is a comma-separated list of exact origins without paths or trailing slashes. Use only HTTPS origins in production. Local loopback HTTP origins are supported for development.
- Set `NODE_ENV=production` for HTTPS deployments. `TRUST_PROXY_HOPS` defaults to zero. Set it only when the backend is reachable exclusively through a trusted proxy path of that exact length.
- Both `DATABASE_URL` and the JWT secret belong in environment configuration. PostgreSQL certificate verification stays enabled.
- Run tracked migrations before serving traffic. Migration 002 adds an optional full name for existing rows. New registrations require a name, and older seeker accounts can use their profile display name.
