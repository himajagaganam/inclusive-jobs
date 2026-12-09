import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { closeDatabase, databasePool, query } from '../src/config/db.js';
import { createAuthService } from '../src/services/auth.js';

const trustedOrigin = 'https://inclusivejobs.example.invalid';
process.env.NODE_ENV = 'production';
process.env.JWT_SECRET = randomBytes(48).toString('base64');
process.env.JWT_TTL_SECONDS = '120';
process.env.AUTH_TRUSTED_ORIGINS = trustedOrigin;
process.env.TRUST_PROXY_HOPS = '0';
const password = `A1!${randomBytes(20).toString('hex')}`;

test('authentication against an isolated PostgreSQL schema', async (suite) => {
  suite.after(closeDatabase);
  const schema = `inclusive_jobs_auth_test_${randomUUID().replaceAll('-', '')}`;
  const client = await databasePool().connect();
  let server;
  try {
    await client.query('BEGIN');
    await client.query(`CREATE SCHEMA ${schema}`);
    for (const file of ['schema.sql', 'migrations/002_user_full_name.sql', 'migrations/003_universal_marketplace.sql', 'migrations/004_dynamic_marketplace.sql']) {
      const sql = await readFile(new URL(`../../database/${file}`, import.meta.url), 'utf8');
      await client.query(sql.replaceAll('inclusive_jobs.', `${schema}.`));
    }

    // Keep registration atomic within the outer rollback-only test transaction.
    const isolatedQuery = (sql, values) => client.query(sql.replaceAll('inclusive_jobs.', `${schema}.`), values);
    const authService = createAuthService({
      query: isolatedQuery,
      async transaction(work) {
        await client.query('SAVEPOINT registration');
        try {
          const result = await work(isolatedQuery);
          await client.query('RELEASE SAVEPOINT registration');
          return result;
        } catch (error) {
          await client.query('ROLLBACK TO SAVEPOINT registration');
          await client.query('RELEASE SAVEPOINT registration');
          throw error;
        }
      },
    });
    server = createApp(authService).listen(0, '127.0.0.1');
    await once(server, 'listening');

    async function request(path, { body, cookie, origin = trustedOrigin, contentType = 'application/json' } = {}) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined && origin) headers.Origin = origin;
      if (body !== undefined) headers['Content-Type'] = contentType;
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        header: response.headers.get('set-cookie'),
        csp: response.headers.get('content-security-policy'),
        data: response.status === 204 ? null : await response.json(),
      };
    }

    function assertPrivateFieldsExcluded(user) {
      assert.deepEqual(Object.keys(user).sort(), ['accountStatus', 'email', 'fullName', 'id', 'organization', 'role']);
      if (user.organization) {
        assert.deepEqual(Object.keys(user.organization).sort(), ['id', 'name', 'providerType', 'verificationStatus']);
      }
    }

    const accounts = {};
    const seeker = { fullName: 'Stage Three Seeker', email: 'seeker@example.invalid', password, role: 'seeker' };
    for (const role of ['seeker', 'employer', 'ngo']) {
      await suite.test(`registers ${role} with the correct profile and safe response`, async () => {
        const fields = role === 'seeker'
          ? { ...seeker, email: ' SEEKER@EXAMPLE.INVALID ' }
          : { fullName: 'Organization Representative', email: `${role}@example.invalid`, password, role, organizationName: `Test ${role}` };
        const response = await request('/auth/register', { body: fields });
        assert.equal(response.status, 201);
        const { user } = response.data;
        assert.equal(user.role, role);
        assert.equal(user.fullName, fields.fullName);
        assert.equal(user.email, `${role}@example.invalid`);
        if (role === 'seeker') {
          assert.equal(user.organization, null);
          const { rows: [profile] } = await isolatedQuery(
            'SELECT display_name FROM inclusive_jobs.seeker_profiles WHERE user_id = $1', [user.id],
          );
          assert.equal(profile.display_name, seeker.fullName);
        } else {
          assert.equal(user.organization.verificationStatus, 'unverified');
          assert.equal(user.organization.name, fields.organizationName);
          assert.equal(user.organization.providerType, role === 'ngo' ? 'ngo' : 'company');
        }
        assertPrivateFieldsExcluded(user);
        accounts[role] = { user, cookie: response.header.split(';', 1)[0] };
      });
    }

    await suite.test('registers household providers without a company name and keeps contact data private', async () => {
      const response = await request('/auth/register', { body: {
        fullName: 'Isolated Household Owner', email: 'household@example.invalid', password,
        role: 'employer', providerType: 'household', privateContactEmail: 'private-contact@example.invalid',
      } });
      assert.equal(response.status, 201);
      assert.equal(response.data.user.organization.name, 'Household');
      assert.equal(response.data.user.organization.providerType, 'household');
      assert.equal(response.data.user.organization.verificationStatus, 'unverified');
      assertPrivateFieldsExcluded(response.data.user);
      const { rows: [provider] } = await isolatedQuery(
        'SELECT private_contact_email FROM inclusive_jobs.organizations WHERE id = $1',
        [response.data.user.organization.id],
      );
      assert.equal(provider.private_contact_email, 'private-contact@example.invalid');
    });

    await suite.test('rejects duplicate normalized emails', async () => {
      const duplicate = await request('/auth/register', { body: { ...seeker, email: 'SEEKER@EXAMPLE.INVALID' } });
      assert.equal(duplicate.status, 409);
    });

    await suite.test('rejects invalid email, weak and oversized passwords, and missing organization name', async () => {
      for (const changes of [
        { email: 'a..b@example.invalid' },
        { password: 'onlylettersandshort' },
        { password: 'A1' + '👋'.repeat(18) },
        { role: 'ngo' },
      ]) {
        const response = await request('/auth/register', { body: { ...seeker, ...changes } });
        assert.equal(response.status, 400);
      }
    });

    await suite.test('blocks public admin registration and supplied privilege fields', async () => {
      for (const changes of [
        { role: 'admin' }, { verificationStatus: 'verified' }, { accountStatus: 'active' },
      ]) {
        const response = await request('/auth/register', { body: { ...seeker, ...changes } });
        assert.equal(response.status, 400);
      }
      const login = await request('/auth/login', { body: { email: seeker.email, password, role: 'admin' } });
      assert.equal(login.status, 400);
    });

    await suite.test('logs in and issues an expiring production cookie with secure attributes', async () => {
      const response = await request('/auth/login', { body: { email: seeker.email, password } });
      assert.equal(response.status, 200);
      assertPrivateFieldsExcluded(response.data.user);
      for (const pattern of [/^__Host-inclusive_jobs_session=/, /; HttpOnly/, /; Secure/, /; SameSite=Lax/, /; Path=\//, /; Max-Age=120/]) {
        assert.ok(pattern.test(response.header), 'Expected cookie attribute is missing.');
      }
      assert.equal(/; Domain=/i.test(response.header), false);
      assert.ok(response.csp);
      accounts.seeker.cookie = response.header.split(';', 1)[0];
    });

    await suite.test('uses generic errors for a wrong password and an unknown account', async () => {
      for (const email of [seeker.email, 'unknown@example.invalid']) {
        const response = await request('/auth/login', { body: { email, password: `${password}x` } });
        assert.equal(response.status, 401);
        assert.deepEqual(response.data, { error: 'Invalid email or password.' });
        assert.equal(response.header, null);
      }
    });

    await suite.test('restores only the caller identity and rejects unauthenticated requests', async () => {
      assert.equal((await request('/auth/me')).status, 401);
      const response = await request(`/auth/me?userId=${accounts.employer.user.id}`, accounts.seeker);
      assert.equal(response.status, 200);
      assert.equal(response.data.user.id, accounts.seeker.user.id);
      assertPrivateFieldsExcluded(response.data.user);
    });

    await suite.test('rejects malformed, tampered and expired JWTs', async () => {
      const [cookieName, token] = accounts.seeker.cookie.split('=');
      const segments = token.split('.');
      segments[2] = (segments[2][0] === 'A' ? 'B' : 'A') + segments[2].slice(1);
      const expired = jwt.sign({}, process.env.JWT_SECRET, {
        algorithm: 'HS256', issuer: 'inclusive-jobs', audience: 'inclusive-jobs-web',
        subject: String(accounts.seeker.user.id), expiresIn: -1,
      });
      for (const invalid of ['invalid', segments.join('.'), expired]) {
        const response = await request('/auth/me', { cookie: `${cookieName}=${invalid}` });
        assert.equal(response.status, 401);
      }
    });

    await suite.test('enforces roles and organization verification against current database state', async () => {
      for (const role of ['seeker', 'employer', 'ngo']) {
        assert.equal((await request(`/auth/access/${role}`, accounts[role])).status, 200);
        assert.equal((await request('/auth/access/admin', accounts[role])).status, 403);
      }
      assert.equal((await request('/auth/access/ngo', accounts.employer)).status, 403);
      assert.equal((await request('/auth/organization-access', accounts.employer)).status, 403);
      await isolatedQuery(
        "UPDATE inclusive_jobs.organizations SET verification_status = 'verified' WHERE owner_user_id = $1",
        [accounts.employer.user.id],
      );
      const organizationRead = await request('/auth/me', accounts.employer);
      assert.equal(organizationRead.data.user.organization.verificationStatus, 'verified');
      assert.equal((await request('/auth/organization-access', accounts.employer)).status, 200);
      assert.equal((await request('/auth/organization-access', accounts.seeker)).status, 403);

      await isolatedQuery(`
        INSERT INTO inclusive_jobs.users (full_name, email, password_hash, role)
        SELECT $1, $2, password_hash, 'admin' FROM inclusive_jobs.users WHERE id = $3
      `, ['Isolated Test Administrator', 'admin@example.invalid', accounts.seeker.user.id]);
      const admin = await request('/auth/login', { body: { email: 'admin@example.invalid', password } });
      assert.equal(admin.status, 200);
      const cookie = admin.header.split(';', 1)[0];
      assert.equal((await request('/auth/access/admin', { cookie })).status, 200);
      assert.equal((await request('/auth/access/seeker', { cookie })).status, 403);
    });

    await suite.test('rejects suspended and closed accounts including previously issued cookies', async () => {
      for (const status of ['suspended', 'closed']) {
        await isolatedQuery('UPDATE inclusive_jobs.users SET account_status = $1 WHERE id = $2', [status, accounts.ngo.user.id]);
        assert.equal((await request('/auth/me', accounts.ngo)).status, 401);
        const response = await request('/auth/login', { body: { email: accounts.ngo.user.email, password } });
        assert.equal(response.status, 401);
        assert.deepEqual(response.data, { error: 'Invalid email or password.' });
      }
    });

    await suite.test('blocks cross-origin and missing-origin mutations and form posts', async () => {
      for (const [path, body] of [
        ['/auth/register', seeker], ['/auth/login', { email: seeker.email, password }], ['/auth/logout', {}],
      ]) {
        const cookie = accounts.seeker.cookie;
        assert.equal((await request(path, { body, cookie, origin: 'https://other.example.invalid' })).status, 403);
        assert.equal((await request(path, { body, cookie, origin: null })).status, 403);
        assert.equal((await request(path, { body, cookie, contentType: 'text/plain' })).status, 400);
      }
    });

    await suite.test('clears logout cookie with matching security attributes', async () => {
      const response = await request('/auth/logout', { body: {}, cookie: accounts.seeker.cookie });
      assert.equal(response.status, 204);
      for (const pattern of [/^__Host-inclusive_jobs_session=;/, /; Path=\//, /; HttpOnly/, /; Secure/, /; SameSite=Lax/, /Expires=Thu, 01 Jan 1970/]) {
        assert.ok(pattern.test(response.header), 'Expected logout cookie attribute is missing.');
      }
      assert.equal((await request('/auth/me')).status, 401);
    });

    await suite.test('rate limits repeated failed requests', async () => {
      let limited = false;
      for (let attempt = 0; attempt < 11; attempt += 1) {
        const response = await request('/auth/login', { body: { email: 'malformed', password } });
        if (response.status === 429) {
          limited = true;
          break;
        }
        assert.equal(response.status, 400);
      }
      assert.ok(limited, 'Expected login rate limit to trigger.');
    });

    await suite.test('keeps public job reads available without authentication', async () => {
      const response = await request('/jobs');
      assert.equal(response.status, 200);
      assert.ok(response.data.jobs.length >= 12);
      const detail = await request(`/jobs/${response.data.jobs[0].id}`);
      assert.equal(detail.status, 200);
      assert.ok(Array.isArray(detail.data.job.required_skills));
    });
  } finally {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
  const { rows: [result] } = await query('SELECT to_regnamespace($1) IS NULL AS removed', [schema]);
  assert.equal(result.removed, true);
});
