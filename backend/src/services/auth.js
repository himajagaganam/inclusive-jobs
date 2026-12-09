import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { databasePool, query } from '../config/db.js';

const safeFields = `
  u.id, u.email, u.role, u.account_status AS "accountStatus",
  COALESCE(u.full_name, p.display_name) AS "fullName",
  CASE WHEN o.id IS NOT NULL THEN json_build_object(
    'id', o.id, 'name', o.name, 'verificationStatus', o.verification_status
  ) END AS organization
`;
const fromUsers = `
  FROM inclusive_jobs.users AS u
  LEFT JOIN inclusive_jobs.seeker_profiles AS p ON p.user_id = u.id
  LEFT JOIN inclusive_jobs.organizations AS o ON o.owner_user_id = u.id
`;

async function transaction(work) {
  const client = await databasePool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client.query.bind(client));
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function createAuthService(database = { query, transaction }) {
  let dummyHash;

  async function findUser(id, runQuery = database.query) {
    const { rows } = await runQuery(`SELECT ${safeFields} ${fromUsers} WHERE u.id = $1`, [id]);
    return rows[0];
  }

  async function register({ fullName, email, password, role, organizationName }) {
    const hash = await bcrypt.hash(password, 12);
    return database.transaction(async (runQuery) => {
      const { rows: [user] } = await runQuery(`
        INSERT INTO inclusive_jobs.users (full_name, email, password_hash, role)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
        RETURNING id
      `, [fullName, email, hash, role]);
      if (!user) return undefined;

      if (role === 'seeker') {
        await runQuery(
          'INSERT INTO inclusive_jobs.seeker_profiles (user_id, display_name) VALUES ($1, $2)',
          [user.id, fullName],
        );
      } else {
        const slug = `org-${randomBytes(16).toString('hex')}`;
        await runQuery(`
          INSERT INTO inclusive_jobs.organizations (owner_user_id, owner_role, name, slug)
          VALUES ($1, $2, $3, $4)
        `, [user.id, role, organizationName, slug]);
      }

      return findUser(user.id, runQuery);
    });
  }

  async function login(email, password) {
    const { rows: [account] } = await database.query(`
      SELECT ${safeFields}, u.password_hash AS hash ${fromUsers} WHERE u.email = $1
    `, [email]);

    if (!account) dummyHash ??= bcrypt.hash(randomBytes(24).toString('hex'), 12);
    const matches = await bcrypt.compare(password, account?.hash ?? await dummyHash);
    if (!matches || account?.accountStatus !== 'active') return undefined;

    const { hash: _hash, ...user } = account;
    return user;
  }

  return { findUser, login, register };
}
