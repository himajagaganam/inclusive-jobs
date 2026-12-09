import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';

test('single-server production hosting preserves the API and direct SPA routes', async () => {
  const root = await mkdtemp(join(tmpdir(),'inclusive-jobs-web-'));
  const hashed = 'index-fixture012.js';
  let server;
  try {
    await mkdir(join(root,'assets'));
    await writeFile(join(root,'index.html'),'<title>InclusiveJobs</title>');
    await writeFile(join(root,'assets',hashed),'console.log("fixture");');
    await writeFile(join(root,'brand.svg'),'<svg xmlns="http://www.w3.org/2000/svg"/>');
    server = createApp(undefined,undefined,{ listPublishedJobs:async()=>[] },undefined,{},root).listen(0,'127.0.0.1');
    await once(server,'listening');
    const origin = 'http://127.0.0.1:'+server.address().port;
    const html = path => fetch(origin+path,{headers:{Accept:'text/html'}});
    for(const path of ['/','/jobs/12','/seeker/dashboard?view=applications','/whatsapp']) {
      const response=await html(path);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('cache-control'),'no-cache');
      assert.match(await response.text(),/InclusiveJobs/u);
    }
    const asset=await fetch(origin+'/assets/'+hashed);
    assert.equal(asset.status,200);
    assert.match(asset.headers.get('cache-control'),/immutable/u);
    for(let request=0;request<120;request++) {
      const list=await fetch(origin+'/api/jobs');
      assert.equal(list.status,200);
      await list.json();
    }
    assert.equal((await fetch(origin+'/api/jobs')).status,429);
    const health=await html('/api/health');
    assert.equal(health.status,200);
    assert.match(health.headers.get('content-type'),/application\/json/u);
    assert.match(health.headers.get('content-security-policy'),/default-src/u);
    assert.equal(health.headers.get('x-powered-by'),null);
    for(const path of ['/api/does-not-exist','/assets','/assets/missing.js','/missing.svg']) {
      const response=await html(path);
      assert.equal(response.status,404);
      assert.match(response.headers.get('content-type'),/application\/json/u);
    }
  } finally {
    if (server) await new Promise(resolve=>server.close(resolve));
    await rm(root,{recursive:true,force:true});
  }
});
