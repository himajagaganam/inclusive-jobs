import pg from 'pg';

let pool;

export function databasePool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is missing');
    }

    const url = new URL(process.env.DATABASE_URL);
    // Keep TLS policy in one place so URL options cannot override it.
    for (const key of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) {
      url.searchParams.delete(key);
    }

    pool = new pg.Pool({
      connectionString: url.toString(),
      ssl: { rejectUnauthorized: true },
      max: 5,
      connectionTimeoutMillis: 5000,
      query_timeout: 10000,
    });
    pool.on('error', () => console.error('An idle database connection failed.'));
  }
  return pool;
}

export function query(sql, values) {
  return databasePool().query(sql, values);
}

export async function transaction(work) {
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

export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
