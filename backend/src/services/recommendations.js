import { check } from '../utils/dashboard-validation.js';
import { eligibleJobs, listEligibleJobs, findEligibleJob } from './jobs.js';
import { rankJobs, scoreJob } from './matching.js';

export function createRecommendations(db, getProfile) {
  async function list(user, limit, offset) {
    const [profile, jobs] = await Promise.all([getProfile(user), listEligibleJobs(db.query)]);
    return { total: jobs.length, items: rankJobs(profile, jobs).slice(offset, offset + limit) };
  }
  async function explanation(user, jobId) {
    const [profile, job] = await Promise.all([getProfile(user), findEligibleJob(jobId, db.query)]);
    check(job, 'Job not found', 404);
    return { job, ...scoreJob(profile, job) };
  }
  async function count() {
    const { rows: [row] } = await db.query(`SELECT count(*)::int AS total FROM (${eligibleJobs}) eligible`);
    return row.total;
  }
  return { list, explanation, count };
}
