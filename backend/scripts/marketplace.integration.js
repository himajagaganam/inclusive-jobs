import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app.js';
import { databasePool, closeDatabase } from '../src/config/db.js';
import { createAuthService } from '../src/services/auth.js';
import { createDashboardService } from '../src/services/dashboard.js';
import { findPublishedJob, listPublishedJobs } from '../src/services/jobs.js';
import { createRecruitmentService } from '../src/services/recruitment.js';

const origin = 'http://127.0.0.1:5173';
process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = randomBytes(48).toString('base64');
process.env.AUTH_TRUSTED_ORIGINS = origin;
const password = `A1!${randomUUID()}`;

test('separate provider, administrator and seeker sessions use the real marketplace lifecycle', async () => {
  const schema = `inclusive_jobs_stage5_${randomUUID().replaceAll('-', '')}`;
  const client = await databasePool().connect();
  let server;
  try {
    await client.query('BEGIN');
    await client.query(`CREATE SCHEMA ${schema}`);
    const files = ['schema.sql', 'migrations/002_user_full_name.sql', 'migrations/003_universal_marketplace.sql',
      'migrations/004_dynamic_marketplace.sql', 'migrations/005_saved_job_title_snapshot.sql', 'migrations/006_recruitment.sql'];
    for (const file of files) {
      const sql = await readFile(new URL(`../../database/${file}`, import.meta.url), 'utf8');
      await client.query(sql.replaceAll('inclusive_jobs.', `${schema}.`));
    }
    let pending = Promise.resolve();
    const query = (sql, values) => {
      const result = pending.then(() => client.query(sql.replaceAll('inclusive_jobs.', `${schema}.`), values));
      pending = result.catch(() => {});
      return result;
    };
    const db = {
      query,
      async transaction(work) {
        await client.query('SAVEPOINT stage5_request');
        try {
          const result = await work(query);
          await client.query('RELEASE SAVEPOINT stage5_request');
          return result;
        } catch (error) {
          await client.query('ROLLBACK TO SAVEPOINT stage5_request');
          await client.query('RELEASE SAVEPOINT stage5_request');
          throw error;
        }
      },
    };
    await query("INSERT INTO inclusive_jobs.users (email,password_hash,role) VALUES ($1,$2,'admin')",
      ['administrator@example.invalid', await bcrypt.hash(password, 12)]);
    const { rows: [facility] } = await query("INSERT INTO inclusive_jobs.accessibility_features (name) VALUES ('Wheelchair access') RETURNING id");
    server = createApp(createAuthService(db), createDashboardService(db), {
      findPublishedJob: id => findPublishedJob(id, query), listPublishedJobs: () => listPublishedJobs(query),
    }, createRecruitmentService(db)).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api`;

    async function request(path, { cookie, method = 'GET', data = {}, requestOrigin = origin, status = 200 } = {}) {
      const headers = {};
      if (cookie) headers.Cookie = cookie;
      if (method !== 'GET') Object.assign(headers, { Origin: requestOrigin, 'Content-Type': 'application/json' });
      const response = await fetch(base + path, { method, headers, body: method === 'GET' ? undefined : JSON.stringify(data) });
      const body = response.status === 204 ? null : await response.json();
      assert.equal(response.status, status, `${method} ${path}: ${body?.error ?? ''}`);
      return { body, cookie: response.headers.get('set-cookie')?.split(';')[0] };
    }

    async function register(name, role, extra = {}) {
      return request('/auth/register', { method: 'POST', status: 201,
        data: { fullName: name, email: `${name.toLowerCase()}@example.invalid`, password, role, ...extra } });
    }

    const owner = await register('Provider', 'employer', { providerType: 'household', providerCity: 'Kochi',
      providerDescription: 'Isolated fixture', privateContactEmail: 'private@example.invalid' });
    const other = await register('Other', 'employer', { providerType: 'individual' });
    const seeker = await register('Seeker', 'seeker');
    const secondSeeker = await register('Second', 'seeker');
    const admin = await request('/auth/login', { method: 'POST', data: { email: 'administrator@example.invalid', password } });
    assert.notEqual(owner.cookie, seeker.cookie);
    const provider = owner.body.user.organization;
    assert.equal(provider.verificationStatus, 'unverified');
    assert.equal(provider.name, 'Household');
    assert.equal(Object.hasOwn(provider, 'privateContactEmail'), false);
    const a = { cookie: admin.cookie }, o = { cookie: owner.cookie }, s = { cookie: seeker.cookie };
    const post = options => ({ ...options, method: 'POST' });

    await request('/employer/jobs', { status: 401 });
    await request('/admin/overview', { ...o, status: 403 });
    await request('/seeker/profile', { ...o, status: 403 });
    await request('/employer/jobs', { ...s, status: 403 });
    await request('/employer/jobs', post({ ...o, status: 403, requestOrigin: 'https://untrusted.example.invalid' }));
    await request('/employer/jobs', post({ ...o, status: 400, data: { organization_id: provider.id } }));
    const payload = {
      title: 'Community theatre assistant', category: 'arts', description: 'Organize stage props and check rehearsal lists.',
      responsibilities: 'Follow a written checklist.', education_level: 'none', min_years_experience: 0,
      training_available: true, location: 'Kochi', employment_type: 'part_time', work_mode: 'on_site',
      salary_min: 120, salary_max: 180, salary_currency: 'INR', salary_frequency: 'hour',
      vacancies: 2, application_deadline: new Date(Date.now() + 14 * 86400000).toISOString(),
      work_schedule: 'Evenings', accommodation_available: true, required_skills: ['Organization', 'Working in a team'],
      accessibility_features: [{ id: facility.id, status: 'confirmed' }],
    };
    const created = await request('/employer/jobs', post({ ...o, status: 201, data: payload }));
    const job = created.body.job;
    assert.equal(job.status, 'draft');
    assert.equal(job.required_skills.length, 2);
    assert.deepEqual(job.accessibility_features, [{ id: facility.id, status: 'confirmed' }]);
    const privateJob = `/employer/jobs/${job.id}`;
    const publicJob = `/jobs/${job.id}`;
    await request(publicJob, { ...s, status: 404 });
    await request(privateJob, { cookie: other.cookie, status: 404 });
    await request(privateJob, { cookie: other.cookie, status: 404, method: 'PATCH', data: { title: 'Attempted access' } });
    await request(`${privateJob}/publish`, post({ ...o, status: 403 }));
    await request(`/admin/providers/${provider.id}/verification`, post({ ...a, status: 204, data: { decision: 'reject' } }));
    await request(`${privateJob}/publish`, post({ ...o, status: 403 }));
    await request(`/admin/providers/${provider.id}/verification`, post({ ...a, status: 204, data: { decision: 'approve' } }));

    const submit = () => request(`${privateJob}/publish`, post(o));
    const review = decision => request(`/admin/jobs/${job.id}/review`, post({ ...a, status: 204, data: { decision } }));
    assert.equal((await submit()).body.job.status, 'pending');
    await request(publicJob, { ...s, status: 404 });
    assert.equal((await request('/admin/overview', a)).body.reviews[0].id, job.id);
    await review('reject');
    assert.equal((await request(privateJob, o)).body.job.status, 'rejected');
    await submit();
    await review('approve');
    const published = (await request(publicJob, s)).body.job;
    assert.equal(published.title, payload.title);
    assert.equal(published.availability, 'open');
    assert.equal(Object.hasOwn(published.organization, 'private_contact_email'), false);
    assert.ok((await request('/jobs', s)).body.jobs.some(item => item.id === job.id));

    const saveUrl = `/seeker/saved-jobs/${job.id}`;
    await request(saveUrl, { ...s, method: 'PUT', status: 204 });
    await request(saveUrl, { ...s, method: 'PUT', status: 204 });
    const saved = () => request('/seeker/saved-jobs', s).then(result => result.body.jobs);
    assert.equal((await saved()).length, 1);
    assert.deepEqual((await request('/seeker/saved-jobs', { cookie: secondSeeker.cookie })).body.jobs, []);
    await request(`${privateJob}/pause`, post(o));
    await request(publicJob, { ...s, status: 404 });
    assert.equal((await saved())[0].availability, 'paused');
    await request(`${privateJob}/reopen`, post(o));
    await request(publicJob, s);
    await request(`${privateJob}/close`, post(o));
    await request(publicJob, { ...s, status: 404 });
    assert.equal((await saved())[0].availability, 'closed');
    await request(`${privateJob}/reopen`, post(o));

    const edited = await request(privateJob, { ...o, method: 'PATCH', data: { title: 'Updated theatre assistant', vacancies: 0 } });
    assert.equal(edited.body.job.status, 'draft');
    assert.equal(edited.body.job.required_skills.length, 2);
    await request(publicJob, { ...s, status: 404 });
    assert.equal((await saved())[0].title, payload.title);
    await request(`${privateJob}/publish`, post({ ...o, status: 409 }));
    await request(privateJob, { ...o, method: 'PATCH', data: { vacancies: 3 } });
    await submit();
    await review('approve');
    assert.equal((await request(publicJob, s)).body.job.title, 'Updated theatre assistant');

    const account = `/admin/users/${owner.body.user.id}/status`;
    await request(account, post({ ...a, status: 204, data: { decision: 'suspend' } }));
    await request('/employer/jobs', { ...o, status: 401 });
    await request(publicJob, { ...s, status: 404 });
    await request(account, post({ ...a, status: 204, data: { decision: 'restore' } }));
    await request(publicJob, s);

    const updated = await request('/seeker/profile', { ...s, method: 'PUT',
      data: { full_name: 'Updated seeker', city: 'Kochi', education_level: 'none', vocational_skills: ['Tailoring'],
        accessibility_needs: 'Written directions', preferred_categories: ['arts'] } });
    assert.equal(updated.body.profile.accessibility_needs, 'Written directions');
    assert.deepEqual((await request('/seeker/profile', s)).body.profile.vocational_skills, ['Tailoring']);
    assert.equal((await request('/seeker/profile', { cookie: secondSeeker.cookie })).body.profile.accessibility_needs, undefined);
    assert.ok((await request('/notifications', o)).body.notifications.some(item => item.message === 'Your job listing was published.'));
    assert.ok((await request('/admin/overview', a)).body.activity.some(item => item.action === 'job_reopened'));
    assert.equal((await request('/employer/jobs', o)).body.stats.published, 1);
    assert.deepEqual((await request('/employer/jobs', { cookie: other.cookie })).body.jobs, []);
    await request(saveUrl, { ...s, method: 'DELETE', status: 204 });
    assert.deepEqual(await saved(), []);
    await query("UPDATE inclusive_jobs.jobs SET application_deadline=now()-interval '1 minute' WHERE id=$1", [job.id]);
    await request(publicJob, { ...s, status: 404 });
    assert.equal((await request(privateJob, o)).body.job.status, 'expired');
    await request(`${privateJob}/pause`, post(o));
    await request(`${privateJob}/reopen`, post({ ...o, status: 409 }));
  } finally {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
      await client.query('ROLLBACK');
    } finally {
      client.release();
      try {
        const { rows: [state] } = await databasePool().query('SELECT to_regnamespace($1) IS NULL AS clean', [schema]);
        assert.equal(state.clean, true);
      } finally {
        await closeDatabase();
      }
    }
  }
});
