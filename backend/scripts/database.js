import { maintenanceTarget } from './support/maintenance-target.js';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { closeDatabase, databasePool, query } from '../src/config/db.js';

const tableNames = [
  'accessibility_features', 'accommodation_requests', 'application_status_history',
  'applications', 'audit_logs', 'job_accessibility_features', 'job_skills', 'jobs',
  'notifications', 'organizations', 'saved_jobs', 'schema_migrations',
  'seeker_accessibility_needs', 'seeker_profiles', 'seeker_skills', 'skills', 'users',
];
const fixtures = [
  ['bridgework-studio@example.invalid', 'employer'],
  ['openpath-collective@example.invalid', 'ngo'],
  ['cleargrain-analytics@example.invalid', 'employer'],
  ['stillwater-support@example.invalid', 'employer'],
  ['candidate-a@example.invalid', 'seeker'],
  ['candidate-b@example.invalid', 'seeker'],
  ...['clear-dawn', 'mango-leaf', 'open-stage', 'everyday-shelf', 'copper-thread', 'handmade-circle', 'learning-lane', 'route-and-river', 'daylight-care', 'wordbridge']
    .map(slug => [`${slug}@example.invalid`, 'employer']),
];
const messagingTables = ['whatsapp_sessions', 'whatsapp_deliveries'];
const recruitmentTables = ['application_interviews', 'assistance_consents', 'assistance_suggestions', 'recruitment_reports'];

class CommandError extends Error {}

const migrationFiles = [
  ['001', '../../database/schema.sql'],
  ['002', '../../database/migrations/002_user_full_name.sql'],
  ['003', '../../database/migrations/003_universal_marketplace.sql'],
  ['004', '../../database/migrations/004_dynamic_marketplace.sql'],
  ['005', '../../database/migrations/005_saved_job_title_snapshot.sql'],
  ['006', '../../database/migrations/006_recruitment.sql'],
  ['007', '../../database/migrations/007_whatsapp_messaging.sql'],
  ['008', '../../database/migrations/008_resume_drafts.sql'],
  ['009', '../../database/migrations/009_whatsapp_notifications.sql'],
];

async function verifyTarget(client, expectedDatabase) {
  // Serialize our migration and seed sessions, including the first migration.
  await client.query("SELECT pg_advisory_xact_lock(hashtext('inclusive_jobs.database_setup'))");

  const { rows: [target] } = await client.query(`
    SELECT current_database() AS name,
           to_regnamespace('inclusive_jobs') IS NOT NULL AS schema_exists
  `);
  if (!expectedDatabase || expectedDatabase !== target.name) {
    throw new CommandError('The connected database name did not match the confirmation.');
  }

  const { rows } = await client.query(`
    SELECT n.nspname AS schema, c.relname AS name, c.relkind AS kind
    FROM pg_class AS c JOIN pg_namespace AS n ON n.oid = c.relnamespace
    WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND left(n.nspname, 3) <> 'pg_'
      AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend AS d
        WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e'
      )
  `);
  const names = rows.map(row => row.name);
  const tracked = names.includes('schema_migrations');
  const expected = new Set(tableNames);
  if (tracked && rows.some(row => row.schema === 'inclusive_jobs' && row.name === 'schema_migrations' && row.kind === 'r')) {
    const { rows: versions } = await client.query("SELECT version FROM inclusive_jobs.schema_migrations WHERE version IN ('006','007','008','009')");
    if (versions.some(row => row.version==='006')) recruitmentTables.forEach(name => expected.add(name));
    if (versions.some(row => row.version==='007')) messagingTables.forEach(name => expected.add(name));
    if (versions.some(row => row.version==='008')) expected.add('resume_drafts');
    if (versions.some(row => row.version==='009')) ['whatsapp_preferences','whatsapp_outbox'].forEach(name => expected.add(name));
  }
  if (rows.some(row => row.schema !== 'inclusive_jobs' || row.kind !== 'r' || !expected.has(row.name))
      || (target.schema_exists && (!tracked || names.length !== expected.size))) {
    throw new CommandError('Unexpected or conflicting database tables found. No changes were applied.');
  }
  return tracked;
}

async function runWrite(action) {
  let target;
  try { target = maintenanceTarget(); }
  catch (error) { throw new CommandError(error.message); }
  const expectedDatabase = target.name;
  const migrations = await Promise.all(migrationFiles.map(async ([version, file]) => {
    const sql = await readFile(new URL(file, import.meta.url), 'utf8');
    const checksum = createHash('sha256').update(sql.replaceAll('\r\n', '\n')).digest('hex');
    return { version, sql, checksum };
  }));
  const client = await databasePool().connect();

  try {
    await client.query('BEGIN');
    const tracked = await verifyTarget(client, expectedDatabase);
    const applied = tracked
      ? (await client.query('SELECT version, checksum FROM inclusive_jobs.schema_migrations ORDER BY version')).rows
      : [];
    if ((tracked && !applied.length) || applied.some((row, index) =>
      row.version !== migrations[index]?.version || row.checksum !== migrations[index]?.checksum)) {
      throw new CommandError('Unexpected migration history or modified migration. No changes were applied.');
    }

    const pending = migrations.slice(applied.length);

    if (action === 'migrate' && !tracked) {
      await client.query('CREATE SCHEMA inclusive_jobs');
      await client.query(`
        CREATE TABLE inclusive_jobs.schema_migrations (
          version text PRIMARY KEY,
          checksum text NOT NULL,
          applied_at timestamptz NOT NULL DEFAULT now()
        )
      `);
    }

    if (action === 'migrate') {
      for (const { version, sql, checksum } of pending) {
        await client.query(sql);
        await client.query(
          'INSERT INTO inclusive_jobs.schema_migrations (version, checksum) VALUES ($1, $2)',
          [version, checksum],
        );
      }
    }

    if (action === 'seed') {
      if (pending.length) throw new CommandError('Run the database migrations before demo seeding.');
      if (target.production) {
        if (process.env.INCLUSIVE_JOBS_SEED_PRODUCTION_DEMO !== 'true') {
          throw new CommandError('Explicit approval is required to seed a production demonstration.');
        }
        await client.query('LOCK TABLE inclusive_jobs.users IN SHARE ROW EXCLUSIVE MODE');
        const { rows:[row] } = await client.query('SELECT EXISTS(SELECT 1 FROM inclusive_jobs.users) AS occupied');
        if (row.occupied) throw new CommandError('Production demonstration seeding requires a fresh database with no accounts.');
      }
      const password = process.env.DEMO_ACCOUNT_PASSWORD ?? '';
      const passwordBytes = Buffer.byteLength(password);
      if (process.env.INCLUSIVE_JOBS_SEED_DEMO !== 'true' || passwordBytes < 12 || passwordBytes > 72) {
        throw new CommandError('Enable demo seeding and supply a demo password of 12 to 72 UTF-8 bytes.');
      }
      const { default: bcrypt } = await import('bcrypt');
      for (const [email, role] of fixtures) {
        const { rows } = await client.query('SELECT role FROM inclusive_jobs.users WHERE email = $1', [email]);
        if (rows.length && rows[0].role !== role) throw new CommandError('A demo account conflicts with an existing role.');
        if (!rows.length) {
          const hash = await bcrypt.hash(password, 12);
          await client.query(
            'INSERT INTO inclusive_jobs.users (email, password_hash, role) VALUES ($1, $2, $3)',
            [email, hash, role],
          );
        }
      }
      const seed = await readFile(new URL('../../database/seed.sql', import.meta.url), 'utf8');
      await client.query(seed);
      const marketplace = await readFile(new URL('../../database/marketplace-seed.sql', import.meta.url), 'utf8');
      await client.query(marketplace);
    }
    await client.query('COMMIT');
    if (action === 'seed') {
      console.log('Demo seed completed.');
    } else if (pending.length) {
      console.log(`Applied migrations: ${pending.map(migration => migration.version).join(', ')}.`);
    } else {
      console.log('All migrations already applied.');
    }
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

const action = process.argv[2];
try {
  if (!process.env.DATABASE_URL) throw new CommandError('DATABASE_URL is missing.');
  if (action === 'check') {
    await query('SELECT 1');
    console.log('Database connection available.');
  } else if (action === 'status') {
    let target;
    try { target = maintenanceTarget(); }
    catch (error) { throw new CommandError(error.message); }
    const { rows:[identity] } = await query("SELECT current_database() AS name, to_regclass('inclusive_jobs.schema_migrations') IS NOT NULL AS tracked");
    if (identity.name !== target.name) throw new CommandError('The connected database name did not match the confirmation.');
    const versions = identity.tracked ? (await query('SELECT version FROM inclusive_jobs.schema_migrations ORDER BY version')).rows.map(row=>row.version) : [];
    console.log(versions.length ? 'Tracked migrations: '+versions.join(', ')+'.' : 'No migrations tracked.');
  } else if (action === 'migrate' || action === 'seed') {
    await runWrite(action);
  } else {
    throw new CommandError('Use check, status, migrate or seed.');
  }
} catch (error) {
  const code = /^[A-Z0-9_]{2,30}$/.test(error.code ?? '') ? ` (${error.code})` : '';
  console.error(error instanceof CommandError ? error.message : `Database command failed${code}.`);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
