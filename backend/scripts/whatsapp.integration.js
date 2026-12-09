import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { recruitmentFixture } from './support/recruitment-fixture.js';
import { whatsappConfig } from '../src/services/whatsapp-cloud.js';

test('PostgreSQL preview and signed webhook share multilingual search without exposing private data',async()=>{
  const config=whatsappConfig({
    WHATSAPP_ENABLED:'true', WHATSAPP_ACCESS_TOKEN:'fixture-only', WHATSAPP_PHONE_NUMBER_ID:'123',
    WHATSAPP_VERIFY_TOKEN:'fixture-verify', WHATSAPP_APP_SECRET:'fixture-app-secret', WHATSAPP_API_VERSION:'v99.0',
    WHATSAPP_SUPPORT_NUMBER:'15551234567', PUBLIC_APP_URL:'https://example.invalid',
  });
  const sent=[];
  let fail=false;
  const transport={send:async(_recipient,response)=>{ sent.push(response); if(fail) throw new Error('Mock failure'); }};
  const { db,base,cleanup,password,email }=await recruitmentFixture(0,'http://127.0.0.1:5173',{config,transport});
  try {
    const call=(path,options)=>fetch(base+path,options);
    async function json(path,body,status=200,cookie) {
      const response=await call(path,{method:body ? 'POST':'GET',
        headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:5173',...(cookie ? {Cookie:cookie} : {})},
        body:body ? JSON.stringify(body):undefined});
      assert.equal(response.status,status,path);
      return {data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
    }
    const provider=await json('/auth/register',{role:'employer',providerType:'household',fullName:'Fixture provider',
      organizationName:'Public provider',email:'provider@example.invalid',password},201);
    const admin=await json('/auth/login',{email,password});
    const id=provider.data.user.organization.id;
    const approved=await call('/admin/providers/'+id+'/verification',{method:'POST',headers:{'Content-Type':'application/json',
      Origin:'http://127.0.0.1:5173',Cookie:admin.cookie},body:'{"decision":"approve"}'});
    assert.equal(approved.status,204);
    await db.query('UPDATE inclusive_jobs.organizations SET private_contact_email=$2 WHERE id=$1',[id,'private@example.invalid']);
    async function insert(title,category,location,state='published',days=2,vacancies=3,moderation='visible') {
      const {rows:[job]}=await db.query(`INSERT INTO inclusive_jobs.jobs
      (organization_id,slug,title,description,location,work_mode,employment_type,publication_status,published_at,
       category,education_level,training_available,vacancies,application_deadline,moderation_status)
       VALUES ($1,$2,$2,'Fixture job',$3,'on_site','part_time',$4,now(),$5,'none',true,$6,
         now()+make_interval(days=>$7),$8) RETURNING id`,[id,title,location,state,category,vacancies,days,moderation]);
      return job.id;
    }
    const music=await insert('Music teacher','arts','Hyderabad');
    const household=await insert('Housekeeping assistant','household','123 Private Street Hyderabad');
    await insert('Housekeeping second','household','Pune');
    await insert('Housekeeping third','household','Pune');
    await insert('Housekeeping fourth','household','Pune');
    await insert('Expired music','arts','Hyderabad','published',-1);
    await insert('Paused music','arts','Hyderabad','paused');
    await insert('Closed music','arts','Hyderabad','closed');
    await insert('Filled music','arts','Hyderabad','published',2,0);
    await insert('Hidden music','arts','Hyderabad','published',2,2,'hidden');
    await db.query(`INSERT INTO inclusive_jobs.job_accessibility_features(job_id,feature_id,status)
      SELECT $1,id,'confirmed' FROM inclusive_jobs.accessibility_features`,[music]);
    const preview='/whatsapp/preview';
    let current=(await json(preview)).data;
    assert.equal(current.supportNumber,'15551234567');
    async function say(text) {
      current=(await json(preview,{text,state:current.state})).data;
      return current.response;
    }
    assert.match(current.response.lines[0],/Welcome/);
    await say('1');
    assert.match((await say('1')).lines[0],/job title/);
    await say('housekeeping');
    assert.equal(current.state.ids.length,3);
    assert.equal(current.state.more,true);
    await say('next');
    assert.equal(current.state.ids.length,1);
    assert.equal(current.state.ids[0],household);
    const detail=await say('1');
    assert.equal(detail.links[1].href,'/jobs/'+household+'/apply');
    assert.doesNotMatch(JSON.stringify(detail),/Private Street|private@example/);
    const publicListing=(await json('/jobs/'+household)).data.job;
    assert.equal(publicListing.location,'Hyderabad');
    assert.doesNotMatch(JSON.stringify(publicListing),/Private Street|private@example/);
    await say('0');
    const status=await say('2');
    assert.deepEqual(status.links.map(link=>link.href),['/seeker/dashboard?view=applications']);
    assert.match(status.lines[0],/Sign in/);
    await say('5'); await say('2');
    await say('భాష మార్చండి');
    assert.match(current.response.lines[0],/స్వాగతం/);
    await say('2');
    await say('సంగీత ఉద్యోగాలు చూపించండి');
    assert.deepEqual(current.state.ids,[music]);
    assert.match((await say('1')).lines.join(' '),/వీల్‌చైర్ ప్రవేశం/u);
    await say('0'); await say('5'); await say('3');
    await say('भाषा बदलें');
    assert.match(current.response.lines[0],/स्वागत/u);
    await say('3');
    await say('हैदराबाद में नौकरियाँ खोजें');
    assert.deepEqual(current.state.ids,[household,music]);
    await say('location=Hyderabad; category=arts; experience=०; education=none; mode=on_site; training=yes; feature=व्हीलचेयर से पहुँच');
    assert.deepEqual(current.state.ids,[music]);
    assert.match((await say('xyz nonsense')).lines[0],/कमांड/u);
    await say('reset');
    assert.equal(current.state.locale,null);
    await json(preview,{text:'0',state:{locale:'invalid'}},400);
    assert.equal(sent.length,0);

    const webhook='/webhooks/whatsapp';
    const verification=token=>call(webhook+'?hub.mode=subscribe&hub.verify_token='+token+'&hub.challenge=12345');
    const verify=await verification(config.verifyToken);
    assert.equal(verify.status,200);
    assert.equal(await verify.text(),'12345');
    assert.equal((await verification('wrong')).status,403);
    const sender='15551234567';
    async function deliver(id,text,signatureValid=true,type='text') {
      const event={object:'whatsapp_business_account',entry:[{changes:[{field:'messages',
        value:{messaging_product:'whatsapp',metadata:{phone_number_id:config.phoneId},messages:[
          {id:'wamid.'+id,from:sender,timestamp:String(Math.floor(Date.now()/1000)),type,text:{body:text}},
        ]}}]}]};
      const body=JSON.stringify(event,null,1);
      const signature='sha256='+createHmac('sha256',config.appSecret).update(body).digest('hex');
      return call(webhook,{method:'POST',body,headers:{'Content-Type':'application/json',
        'X-Hub-Signature-256':signatureValid ? signature:'sha256='+('0'.repeat(64))}});
    }
    assert.equal((await deliver('bad','1',false)).status,401);
    assert.equal((await call(webhook,{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}})).status,401);
    const duplicates=await Promise.all([deliver('same','1'),deliver('same','1')]);
    assert.deepEqual(duplicates.map(item=>item.status),[200,200]);
    assert.equal(sent.length,1);
    await deliver('jobs','Find music jobs');
    assert.match(sent.at(-1).lines.join(' '),/Music teacher/);
    assert.equal((await deliver('pick','1')).status,200);
    assert.equal(sent.at(-1).links[1].href,'https://example.invalid/jobs/'+music+'/apply');
    await deliver('unsupported','',true,'audio');
    assert.match(sent.at(-1).lines[0],/text message/);
    fail=true;
    assert.equal((await deliver('failed','0')).status,502);
    const beforeRetry=sent.length;
    assert.equal((await deliver('failed','0')).status,200);
    assert.equal(sent.length,beforeRetry);
    fail=false;
    await db.query("UPDATE inclusive_jobs.whatsapp_sessions SET expires_at=now()-interval '1 minute'");
    await deliver('expired','hello');
    assert.match(sent.at(-1).lines[0],/Welcome/);
    const {rows}=await db.query('SELECT sender_hash,state FROM inclusive_jobs.whatsapp_sessions');
    assert.match(rows[0].sender_hash,/^[a-f0-9]{64}$/u);
    assert.doesNotMatch(JSON.stringify(rows),new RegExp(sender));
    for(let index=0;index<28;index++) assert.equal((await verification('wrong')).status,403);
    assert.equal((await verification(config.verifyToken)).status,429);
  } finally { await cleanup(); }
});
