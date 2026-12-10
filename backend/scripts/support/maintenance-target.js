export function maintenanceTarget(environment = process.env) {
  const production = environment.NODE_ENV === 'production';
  const name = production ? environment.INCLUSIVE_JOBS_PROD_DATABASE : environment.INCLUSIVE_JOBS_DEV_DATABASE;
  if (!name) throw new Error(production ? 'Confirm the approved production database name.' : 'Confirm the dedicated development database name.');
  if (production) {
    const host = environment.INCLUSIVE_JOBS_PROD_HOST;
    let url;
    try { url = new URL(environment.DATABASE_URL); } catch { throw new Error('Configure the approved production database connection.'); }
    if (!['postgres:','postgresql:'].includes(url.protocol) || !host || url.hostname !== host || !host.endsWith('.neon.tech')) {
      throw new Error('Production database hostname confirmation did not match.');
    }
  }
  return { name, production };
}
