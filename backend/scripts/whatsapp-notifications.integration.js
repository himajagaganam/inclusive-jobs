import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { recruitmentFixture } from './support/recruitment-fixture.js';
import { whatsappConfig } from '../src/services/whatsapp-cloud.js';
import { createWhatsAppOutbox, enqueueWhatsApp } from '../src/services/whatsapp-outbox.js';
import { notification } from '../src/services/recruitment-access.js';

test('verified opt-in queues private recruitment notifications and processes mock delivery safely',async()=>{
  const config=whatsappConfig({
    WHATSAPP_ENABLED:'true', WHATSAPP_ACCESS_TOKEN:'fixture-only', WHATSAPP_PHONE_NUMBER_ID:'123',
    WHATSAPP_VERIFY_TOKEN:'fixture-verify', WHATSAPP_APP_SECRET:'fixture-app-secret', WHATSAPP_API_VERSION:'v99.0',
    PUBLIC_APP_URL:'https://example.invalid',WHATSAPP_NOTIFICATION_TEMPLATE:'application_update',
    WHATSAPP_NOTIFICATION_NUMBER:'15551234567',WHATSAPP_NOTIFICATION_KEY:'c3'.repeat(32),
  });
  const deliveries=[];
  let responseMode='';
  const transport={send:async()=>{},sendTemplate:async (number,message,token)=>{
    deliveries.push({number,message,token});
    if (responseMode==='retry') {const error=new Error('Mock 429');error.retryable=true;throw error;}
    if (responseMode==='uncertain') throw new Error('Mock connection loss');
    return 'wamid.mock-'+deliveries.length;
  }};
  const origin='http://127.0.0.1:5173';
  const {db,base,cleanup,email,password}=await recruitmentFixture(0,origin,{config,transport});
  try{
    const path='/seeker/whatsapp';
    const phone='15551234568';
    const categories=['applications','interviews','offers','accommodations'];
    const queue=()=>db.query('SELECT * FROM inclusive_jobs.whatsapp_outbox ORDER BY notification_id').then(result=>result.rows);
    const worker=createWhatsAppOutbox(db,config,transport);
    async function req(route,cookie,method='GET',body,status=200){
      const res=await fetch(base+route,{method,headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{})},
        body:body===undefined ? undefined : JSON.stringify(body)});
      const data=status===204 ? null : await res.json();
      assert.equal(res.status,status,method+' '+route+' '+(data?.error??''));
      return {data,cookie:res.headers.get('set-cookie')?.split(';')[0]};
    }
    const login=await req('/auth/login',null,'POST',{email,password});
    const register=(name,role='seeker')=>req('/auth/register',null,'POST',{fullName:name,email:name+'@example.invalid',password,role,
      ...(role==='employer'?{providerType:'individual'}:{})},201);
    const seeker=await register('Candidate');
    const other=await register('Other');
    const provider=await register('Provider','employer');
    const owner=seeker.cookie;
    await req(path,null,'GET',undefined,401);
    await req(path,provider.cookie,'GET',undefined,403);
    const prefs=(language='en-IN',enabled=true,selected=categories)=>({enabled,language,categories:selected,confirm:true});
    const link=(cookie=owner)=>req(path+'/link',cookie,'POST',{phone:'+'+phone,language:'te-IN',confirm:true});
    const body=(await link()).data;
    const command=new URL(body.verificationUrl).searchParams.get('text');
    await req(path,owner,'PUT',prefs(),409);
    let sequence=0;
    async function webhook(payload,valid=true){
      const input=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',
        value:{messaging_product:'whatsapp',metadata:{phone_number_id:config.phoneId},...payload}}]}]});
      const signature=createHmac('sha256',config.appSecret).update(input).digest('hex');
      return fetch(base+'/webhooks/whatsapp',{method:'POST',headers:{'Content-Type':'application/json',
        'X-Hub-Signature-256':'sha256='+(valid?signature:'0'.repeat(64))},body:input});
    }
    const receive=(text,from=phone)=>webhook({messages:[{id:'wamid.in-'+(++sequence),from,
      timestamp:String(Math.floor(Date.now()/1000)),type:'text',text:{body:text}}]});
    const getPrefs=()=>req(path,owner).then(result=>result.data);
    assert.equal((await receive(command,'15551234569')).status,200);
    assert.equal((await getPrefs()).current.verified_at,null);
    assert.equal((await receive(command)).status,200);
    assert.ok((await getPrefs()).current.verified_at);
    assert.equal((await getPrefs()).current.enabled_at,null);
    assert.equal((await req(path,other.cookie)).data.current,null);
    assert.ok(!(await db.query('SELECT phone_ciphertext,phone_hash FROM inclusive_jobs.whatsapp_preferences')).rows
      .some(row=>Object.values(row).some(value=>value.includes(phone))));
    await req(path,owner,'PUT',{...prefs(),confirm:false},400);
    await req(path,owner,'PUT',prefs('te-IN'),204);

    const org=provider.data.user.organization.id;
    await req('/admin/providers/'+org+'/verification',login.cookie,'POST',{decision:'approve'},204);
    const {data:{job}}=await req('/employer/jobs',provider.cookie,'POST',{
      title:'Fixture work',category:'household',description:'Public demo only.',location:'Kochi',vacancies:2,
      application_deadline:new Date(Date.now()+864000000).toISOString(),
    },201);
    await req('/employer/jobs/'+job.id+'/publish',provider.cookie,'POST',{});
    await req('/admin/jobs/'+job.id+'/review',login.cookie,'POST',{decision:'approve'},204);
    async function apply(cookie){
      const jobPath='/jobs/'+job.id;
      const {data:{version}}=await req(jobPath+'/application-preview',cookie);
      return (await req(jobPath+'/applications',cookie,'POST',{version,confirm:true},201)).data.id;
    }
    const id=await apply(owner);
    const outsiderId=await apply(other.cookie);
    const app='/employer/applications/'+id;
    const state=(status,terms)=>req(app+'/status',provider.cookie,'PATCH',{status,...(terms?{offer_terms:terms}:{})},204);
    await state('under_review');
    assert.deepEqual((await queue()).map(row=>row.event_type),['application_submitted','under_review']);
    assert.ok((await queue()).every(row=>row.application_id===id));
    assert.equal(deliveries.length,0);
    // The same in-app event cannot be enqueued twice.
    const [first]=await queue();
    await enqueueWhatsApp(db.query,first.notification_id,first.seeker_id,'application_submitted',{applicationId:id});
    assert.equal((await queue()).length,2);
    // Rolled-back events stay invisible to workers.
    await assert.rejects(db.transaction(async run=>{
      await notification(run,first.seeker_id,'application_submitted',{applicationId:id});
      throw new Error('Rollback fixture');
    }),/Rollback fixture/);
    assert.equal((await queue()).length,2);

    responseMode='retry';
    await worker.drain(1);
    assert.equal((await queue())[0].status,'pending');
    assert.equal((await queue())[0].attempts,1);
    responseMode='';
    await db.query("UPDATE inclusive_jobs.whatsapp_outbox SET available_at=now() WHERE status='pending'");
    await Promise.all([worker.drain(),worker.drain()]);
    assert.equal(deliveries.length,3);
    assert.ok(deliveries.every(item=>item.number===phone && item.message.language==='te'));
    let item=(await queue())[0];
    assert.equal(item.status,'sent');
    assert.equal(item.attempts,2);
    const receipt={statuses:[{id:item.provider_message_id,status:'delivered',biz_opaque_callback_data:item.attempt_token}]};
    assert.equal((await webhook(receipt,false)).status,401);
    assert.equal((await queue())[0].status,'sent');
    assert.equal((await webhook(receipt)).status,200);
    assert.equal((await queue())[0].status,'delivered');
    assert.equal((await webhook({statuses:[{id:item.provider_message_id,status:'sent'}]})).status,200);
    assert.equal((await queue())[0].status,'delivered');

    await req(path,owner,'PUT',prefs('hi-IN'),204);
    await state('shortlisted');
    const interview={starts_at:new Date(Date.now()+172800000).toISOString(),time_zone:'Asia/Kolkata',interview_type:'telephone',instructions:'Private meeting detail'};
    await req(app+'/interview',provider.cookie,'POST',interview,204);
    await req(app+'/interview',provider.cookie,'PATCH',interview,204);
    await req(app+'/interview',provider.cookie,'PATCH',{cancel:true},204);
    await req('/seeker/applications/'+id+'/accommodations',owner,'POST',{category:'written',details:'Private adjustment',share:true},204);
    const application=(await req(app,provider.cookie)).data;
    await req('/employer/accommodations/'+application.accommodations[0].id,provider.cookie,'PATCH',{status:'accepted',note:'Private accommodation response'},204);
    await state('selected');await state('offered','Private offer terms');
    await req('/seeker/applications/'+id+'/offer-response',owner,'POST',{decision:'accept',confirm:true},204);
    await worker.drain(1);
    assert.equal(deliveries.at(-1).message.language,'hi');
    await req(path,owner,'PUT',prefs('en-IN'),204);
    await worker.drain(15);
    assert.equal(deliveries.at(-1).message.language,'en');
    assert.doesNotMatch(JSON.stringify(deliveries),/Private|Fixture work/u);
    assert.deepEqual((await queue()).map(row=>row.event_type),[
      'application_submitted','under_review','shortlisted','interview_scheduled','interview_rescheduled','interview_cancelled',
      'accommodation_updated','application_selected','offer_received','offer_accepted',
    ]);

    // Rejection is possible on a separate application while using the same verified account.
    const different=(await req('/employer/jobs',provider.cookie,'POST',{
      title:'Second fixture work',category:'household',description:'Public data.',location:'Kochi',vacancies:1,
      application_deadline:new Date(Date.now()+864000000).toISOString(),
    },201)).data.job;
    await req('/employer/jobs/'+different.id+'/publish',provider.cookie,'POST',{});
    await req('/admin/jobs/'+different.id+'/review',login.cookie,'POST',{decision:'approve'},204);
    const version=(await req('/jobs/'+different.id+'/application-preview',owner)).data.version;
    const rejected=(await req('/jobs/'+different.id+'/applications',owner,'POST',{version,confirm:true},201)).data.id;
    await req('/employer/applications/'+rejected+'/status',provider.cookie,'PATCH',{status:'rejected'},204);
    assert.equal((await queue()).at(-1).event_type,'application_rejected');
    responseMode='uncertain';await worker.drain(1);
    item=(await queue()).at(-2);
    assert.equal(item.status,'failed');
    assert.equal(item.attempts,1);
    const response=await receive('STOP');assert.equal(response.status,200);
    assert.equal((await getPrefs()).current.enabled_at,null);
    const before=deliveries.length;
    await worker.drain();
    assert.equal(deliveries.length,before);
    assert.equal((await queue()).at(-1).status,'cancelled');
    await req('/employer/applications/'+outsiderId+'/status',provider.cookie,'PATCH',{status:'rejected'},204);
    assert.equal((await queue()).length,12);
    await receive(command);assert.equal((await getPrefs()).current.enabled_at,null);
    await req(path,owner,'PUT',prefs('en-IN',true,['interviews']),204);
    await db.transaction(run=>notification(run,first.seeker_id,'offer_accepted',{applicationId:id}));
    assert.equal((await queue()).length,12);
    assert.equal(await createWhatsAppOutbox(db,{...config,notificationsEnabled:false},transport).drain(),0);
    await req(path,owner,'DELETE',{confirm:true},204);
    assert.equal((await getPrefs()).current,null);
  } finally {await cleanup();}
});
