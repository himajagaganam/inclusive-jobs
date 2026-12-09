import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import test, { after } from 'node:test';
import app from '../src/app.js';
import { closeDatabase, databasePool, query } from '../src/config/db.js';

after(closeDatabase);

test('isolated schema seeds twice and rejects duplicate applications', async () => {
  const schema = `inclusive_jobs_test_${randomUUID().replaceAll('-', '')}`;
  const baseline = await readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8');
  const seed = await readFile(new URL('../../database/seed.sql', import.meta.url), 'utf8');
  const client = await databasePool().connect();
  try {
    await client.query('BEGIN');
    // The generated schema name contains only letters, digits and underscores.
    await client.query(`CREATE SCHEMA ${schema}`);
    await client.query(baseline.replaceAll('inclusive_jobs.', `${schema}.`));
    const accounts = await client.query(`
      INSERT INTO ${schema}.users (email, password_hash, role)
      SELECT email, password_hash, role FROM inclusive_jobs.users
      WHERE email = ANY($1::text[])
    `, [[
      'bridgework-studio@example.invalid', 'openpath-collective@example.invalid',
      'cleargrain-analytics@example.invalid', 'stillwater-support@example.invalid',
      'candidate-a@example.invalid', 'candidate-b@example.invalid',
    ]]);
    assert.equal(accounts.rowCount, 6);

    for (let run = 0; run < 2; run += 1) {
      await client.query(seed.replaceAll('inclusive_jobs.', `${schema}.`));
      const { rows: [counts] } = await client.query(`
        SELECT
          (SELECT count(*)::int FROM ${schema}.organizations) AS organizations,
          (SELECT count(*)::int FROM ${schema}.jobs) AS jobs,
          (SELECT count(*)::int FROM ${schema}.applications) AS applications,
          (SELECT count(*)::int FROM ${schema}.application_status_history) AS history,
          (SELECT count(*)::int FROM ${schema}.notifications) AS notifications
      `);
      assert.deepEqual(counts, { organizations: 4, jobs: 12, applications: 2, history: 2, notifications: 2 });
    }

    await assert.rejects(
      client.query(`
        INSERT INTO ${schema}.applications (seeker_id, job_id)
        SELECT seeker_id, job_id FROM ${schema}.applications LIMIT 1
      `),
      { code: '23505', constraint: 'applications_seeker_id_job_id_key' },
    );
  } finally {
    try {
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
  const { rows: [result] } = await query('SELECT to_regnamespace($1) IS NULL AS removed', [schema]);
  assert.equal(result.removed, true);
});

test('public endpoints serve PostgreSQL data from the seeded development schema', async (context) => {
  const result = await query(`
    SELECT
      (SELECT count(*)::int FROM inclusive_jobs.organizations) AS organizations,
      (SELECT count(*)::int FROM inclusive_jobs.jobs) AS jobs,
      (SELECT count(*)::int FROM inclusive_jobs.skills) AS skills,
      (SELECT count(*)::int FROM inclusive_jobs.accessibility_features) AS features,
      (SELECT count(*)::int FROM inclusive_jobs.seeker_profiles) AS candidates,
      (SELECT count(*)::int FROM inclusive_jobs.applications) AS applications,
      (SELECT count(*)::int FROM inclusive_jobs.notifications) AS notifications
  `).catch(() => { throw new Error('Could not query the development database. Verify its connection and run migration and seed.'); });
  assert.deepEqual(result.rows[0], {
    organizations: 4, jobs: 12, skills: 16, features: 8, candidates: 2, applications: 2, notifications: 2,
  });

  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const processHealth = await fetch(`${base}/health`);
  assert.equal(processHealth.status, 200);
  assert.deepEqual(await processHealth.json(), { status: 'ok' });

  const health = await fetch(`${base}/health/db`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const list = await fetch(`${base}/jobs`);
  assert.equal(list.status, 200);
  const { jobs } = await list.json();
  assert.equal(jobs.length, 12);
  assert.ok(jobs.every(job => job.organization.name.includes('Fictional Demo')));

  const details = await fetch(`${base}/jobs/${jobs[0].id}`);
  assert.equal(details.status, 200);
  const { job } = await details.json();
  assert.equal(job.required_skills.length, 2);
  assert.ok(job.accessibility_features.every(feature =>
    ['confirmed', 'unavailable', 'unknown'].includes(feature.status)));
  assert.equal(job.accessibility_features.length, 3);
  assert.equal(Object.hasOwn(job, 'seeker_accessibility_needs'), false);

  const invalid = await fetch(`${base}/jobs/invalid`);
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'Invalid job ID' });

  const missing = await fetch(`${base}/jobs/2147483647`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Job not found' });
});
