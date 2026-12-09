import bcrypt from 'bcrypt';
import { closeDatabase, transaction } from '../src/config/db.js';
import { validateRegistration } from '../src/utils/auth-validation.js';

try {
  if (process.env.NODE_ENV === 'production' || process.env.INCLUSIVE_JOBS_CREATE_ADMIN !== 'true') {
    throw new Error('Enable explicit administrator creation for the development database.');
  }
  const { value } = validateRegistration({
    role: 'seeker', fullName: process.env.ADMIN_DISPLAY_NAME,
    email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
  });
  if (!value) throw new Error('Supply a display name, valid email, and a strong password.');
  if (!process.env.INCLUSIVE_JOBS_DEV_DATABASE) throw new Error('Confirm the intended development database.');
  const hash = await bcrypt.hash(value.password, 12);
  const created = await transaction(async run => {
    const { rows: [target] } = await run('SELECT current_database() AS name');
    if (target.name !== process.env.INCLUSIVE_JOBS_DEV_DATABASE) throw new Error('Development database confirmation did not match.');
    const { rowCount } = await run(`INSERT INTO inclusive_jobs.users (full_name,email,password_hash,role)
      VALUES ($1,$2,$3,'admin') ON CONFLICT (email) DO NOTHING`, [value.fullName, value.email, hash]);
    return rowCount === 1;
  });
  console.log(created ? 'Administrator account created.' : 'No account changed. That email already exists.');
} catch (error) {
  console.error(error.code ? 'Administrator creation failed.' : error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
