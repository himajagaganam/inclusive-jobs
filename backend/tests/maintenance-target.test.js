import assert from 'node:assert/strict';
import test from 'node:test';
import { maintenanceTarget } from '../scripts/support/maintenance-target.js';

test('production maintenance needs a separately confirmed Neon endpoint and database',()=>{
  const settings={NODE_ENV:'production',DATABASE_URL:'postgres://approved.neon.tech/portfolio',
    INCLUSIVE_JOBS_DEV_DATABASE:'development',INCLUSIVE_JOBS_PROD_DATABASE:'portfolio'};
  assert.throws(()=>maintenanceTarget(settings),/hostname confirmation/);
  assert.throws(()=>maintenanceTarget({...settings,INCLUSIVE_JOBS_PROD_HOST:'different.neon.tech'}),/hostname confirmation/);
  assert.throws(()=>maintenanceTarget({...settings,INCLUSIVE_JOBS_PROD_DATABASE:undefined}),/production database name/);
  assert.deepEqual(maintenanceTarget({...settings,INCLUSIVE_JOBS_PROD_HOST:'approved.neon.tech'}),{name:'portfolio',production:true});
  assert.deepEqual(maintenanceTarget({INCLUSIVE_JOBS_DEV_DATABASE:'development'}),{name:'development',production:false});
});
