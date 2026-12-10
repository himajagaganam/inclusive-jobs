import { randomUUID, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import { closeDatabase, query, transaction } from '../../src/config/db.js';
import { createAuthService } from '../../src/services/auth.js';
import { createDashboardService } from '../../src/services/dashboard.js';
import { createRecruitmentService } from '../../src/services/recruitment.js';
import { findPublishedJob, listPublishedJobs } from '../../src/services/jobs.js';

export async function recruitmentFixture(port = 0, origin = 'http://127.0.0.1:5173', messaging = {}) {
  process.env.NODE_ENV = 'development';
  process.env.JWT_SECRET = randomBytes(48).toString('base64');
  process.env.AUTH_TRUSTED_ORIGINS = origin;
  const schema = `inclusive_jobs_stage6_${randomUUID().replaceAll('-', '')}`;
  const password = `A1!${randomUUID()}`;
  const email = 'stage6-admin@example.invalid';
  const scoped = run => (sql, values) => run(sql.replaceAll('inclusive_jobs.', `${schema}.`),values);
  const db = { query:scoped(query), transaction:work=>transaction(run=>work(scoped(run))) };
  let created = false;
  let server;

  async function cleanup() {
    try {
      if (server) await new Promise(resolve=>server.close(resolve));
      if (created && /^inclusive_jobs_stage6_[a-f0-9]{32}$/.test(schema)) {
        await query(`DROP SCHEMA ${schema} CASCADE`);
        const { rows:[result] } = await query('SELECT to_regnamespace($1) IS NULL AS gone',[schema]);
        if (!result.gone) throw new Error('Isolated recruitment schema was not removed.');
        created = false;
      }
    } finally {
      await closeDatabase();
    }
  }

  try {
    await transaction(async run => {
      await run(`CREATE SCHEMA ${schema}`);
      for (const file of [
        'schema.sql','migrations/002_user_full_name.sql','migrations/003_universal_marketplace.sql',
        'migrations/004_dynamic_marketplace.sql','migrations/005_saved_job_title_snapshot.sql','migrations/006_recruitment.sql','migrations/007_whatsapp_messaging.sql','migrations/008_resume_drafts.sql',
        'migrations/009_whatsapp_notifications.sql',
      ]) {
        const sql = await readFile(new URL(`../../../database/${file}`, import.meta.url),'utf8');
        await scoped(run)(sql);
      }
      await scoped(run)("INSERT INTO inclusive_jobs.users (full_name,email,password_hash,role) VALUES ('Isolated administrator',$1,$2,'admin')",
        [email,await bcrypt.hash(password,12)]);
      await scoped(run)("INSERT INTO inclusive_jobs.accessibility_features(name) VALUES ('Wheelchair access')");
    });
    created = true;
    server = createApp(createAuthService(db), createDashboardService(db), {
      listPublishedJobs:()=>listPublishedJobs(db.query),findPublishedJob:id=>findPublishedJob(id,db.query),
    },createRecruitmentService(db),{...messaging,db}).listen(port,'127.0.0.1');
    await once(server,'listening');
    return { db, cleanup, password, email, base:`http://127.0.0.1:${server.address().port}/api` };
  } catch(error) {
    await cleanup();
    throw error;
  }
}
