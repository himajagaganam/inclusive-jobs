import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import app from '../src/app.js';

test('a missing database configuration produces sanitized API responses', async (context) => {
  const previousUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  context.after(() => {
    if (previousUrl !== undefined) process.env.DATABASE_URL = previousUrl;
  });

  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const health = await fetch(`${base}/health/db`);
  assert.equal(health.status, 503);
  assert.deepEqual(await health.json(), { status: 'unavailable' });

  const jobs = await fetch(`${base}/jobs`);
  assert.equal(jobs.status, 500);
  assert.deepEqual(await jobs.json(), { error: 'Internal server error' });

  const invalid = await fetch(`${base}/jobs/2147483648`);
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'Invalid job ID' });
});
