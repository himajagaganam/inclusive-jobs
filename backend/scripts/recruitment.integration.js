import assert from 'node:assert/strict';
import test from 'node:test';
import { recruitmentFixture } from './support/recruitment-fixture.js';

test('recruitment is private, consent-based, and counts accepted offers atomically', async () => {
  const { db,cleanup,password,email,base } = await recruitmentFixture();
  const origin = 'http://127.0.0.1:5173';
  try {
    async function request(path,{ cookie, method='GET', body={}, status=200, requestOrigin=origin }={}) {
      const headers = {};
      if (cookie) headers.Cookie=cookie;
      if (method!=='GET') Object.assign(headers,{ 'Content-Type':'application/json', Origin:requestOrigin });
      const response = await fetch(base+path,{ method,headers,body:method==='GET'?undefined:JSON.stringify(body) });
      const data = response.status===204?null:await response.json();
      if(status!==null) assert.equal(response.status,status,`${method} ${path} ${data?.error??''}`);
      return { data,status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0] };
    }
    const post = (path,cookie,body={},status=204) => request(path,{ cookie,method:'POST',body,status });
    const patch = (path,cookie,body={},status=204) => request(path,{ cookie,method:'PATCH',body,status });
    const get = (path,cookie,status=200) => request(path,{ cookie,status });
    async function register(name,role,extra={}) {
      return post('/auth/register',null,{ fullName:name,email:`${name.toLowerCase()}@example.invalid`,password,role,...extra },201);
    }
    const administrator = await post('/auth/login',null,{ email,password },200);
    const provider = await register('Provider','employer',{providerType:'individual'});
    const outsiderProvider = await register('Outsider','employer',{providerType:'individual'});
    const ngo = await register('Assistance','ngo',{organizationName:'Isolated NGO'});
    const seeker = await register('Seeker','seeker');
    const second = await register('Second','seeker');
    const third = await register('Third','seeker');
    const withdrawing = await register('Withdrawing','seeker');
    const { cookie:admin } = administrator;
    const { cookie:owner } = provider;
    const { cookie:applicant } = seeker;
    const { cookie:helper } = ngo;
    await post(`/admin/providers/${provider.data.user.organization.id}/verification`,admin,{decision:'approve'});
    await post(`/admin/providers/${ngo.data.user.organization.id}/verification`,admin,{decision:'approve'});
    const created = await post('/employer/jobs',owner,{
      title:'Community garden assistant',category:'trades',description:'Care for seedlings and prepare a tool checklist.',
      education_level:'none',min_years_experience:0,location:'Kochi',vacancies:2,
      application_deadline:new Date(Date.now()+10*86400000).toISOString(),
    },201);
    const { id:job }=created.data.job;
    const opening=`/jobs/${job}`;
    await get(`${opening}/application-preview`,applicant,409);
    await post(`/employer/jobs/${job}/publish`,owner,{},200);
    await post(`/admin/jobs/${job}/review`,admin,{decision:'approve'});
    assert.ok((await get('/jobs',applicant)).data.jobs.some(item=>item.id===job));
    await request('/seeker/profile',{cookie:applicant,method:'PUT',body:{full_name:'Seeker',city:'Kochi',education_level:'none',
      skills:['Gardening'],contact:'private@example.invalid',accessibility_needs:'Private note'}});
    const profile=(await get(`${opening}/application-preview`,applicant)).data;
    assert.equal(profile.profile.full_name,'Seeker');
    assert.equal(profile.profile.contact,undefined);
    assert.equal(profile.profile.accessibility_needs,undefined);

    await get('/seeker/recommendations',null,401);
    await get('/seeker/recommendations',owner,403);
    await get('/admin/analytics',owner,403);
    await get('/seeker/recommendations?limit=25',applicant,400);
    await get('/seeker/recommendations?offset=-1',applicant,400);
    assert.equal((await get('/seeker/recommendations?limit=1',second.cookie)).data.items[0].score,null);
    assert.equal((await get('/seeker/recommendations',applicant)).data.items[0].job.id,job);
    assert.equal((await get('/seeker/recommendations/'+job+'/explanation',applicant)).data.score,25);
    assert.equal((await get('/employer/analytics',outsiderProvider.cookie)).data.applications,0);
    assert.equal((await get('/employer/analytics',outsiderProvider.cookie)).data.acceptance_rate,null);
    await get('/employer/analytics?job='+job,outsiderProvider.cookie,404);
    assert.equal((await get('/admin/analytics',admin)).data.published,1);
    await get('/ngo/assistance/1/profile',helper,404);
    await post('/seeker/assistance',applicant,{organization_id:ngo.data.user.organization.id});
    const consent=(await get('/seeker/assistance',applicant)).data.consents[0].id;
    await get(`/ngo/assistance/${consent}/profile`,helper,404);
    await patch(`/seeker/assistance/${consent}`,second.cookie,{decision:'grant',share_profile:true,confirm:true},404);
    await patch(`/seeker/assistance/${consent}`,applicant,{decision:'grant',share_profile:true,confirm:true});
    const shared=(await get(`/ngo/assistance/${consent}/profile`,helper)).data.profile;
    assert.deepEqual(shared.skills,['Gardening']);
    assert.equal(shared.accessibility_needs,undefined);
    await post(`/ngo/assistance/${consent}/suggestions`,helper,{job_id:job,note:'Review the garden tasks.'});
    const suggestion=(await get('/seeker/assistance',applicant)).data.suggestions[0].id;

    await request(`${opening}/applications`,{cookie:applicant,method:'POST',status:403,requestOrigin:'https://untrusted.example.invalid'});
    await post(`${opening}/applications`,applicant,{version:profile.version},400);
    await post(`${opening}/applications`,helper,{version:profile.version,confirm:true},403);
    const {data:{id}}=await post(`${opening}/applications`,applicant,{
      version:profile.version,confirm:true,introduction:'I help at a community garden.',suggestion_id:suggestion,
    },201);
    await post(`${opening}/applications`,applicant,{version:profile.version,confirm:true},409);
    assert.deepEqual((await get('/ngo/analytics',helper)).data,{
      relationships:1,suggestions:1,assistance_events:3,assisted_applications:1,assisted_acceptances:0,
    });
    await patch(`/seeker/assistance/${consent}`,applicant,{decision:'revoke',confirm:true});
    assert.equal((await get('/ngo/analytics',helper)).data.assisted_applications,0);
    await get(`/ngo/assistance/${consent}/profile`,helper,404);
    await post(`${opening}/applications`,applicant,{version:profile.version,confirm:true,suggestion_id:suggestion},409);

    const seekerPath=`/seeker/applications/${id}`;
    const providerPath=`/employer/applications/${id}`;
    const detail=async()=> (await get(seekerPath,applicant)).data;
    assert.equal((await detail()).application.status,'submitted');
    assert.equal((await detail()).application.assisted_by,'Isolated NGO');
    assert.equal((await get(`/employer/jobs/${job}/applications`,owner)).data.stats.submitted,1);
    await get(providerPath,outsiderProvider.cookie,404);
    await get(seekerPath,second.cookie,404);
    await get(providerPath,helper,404);
    await patch(`${providerPath}/status`,owner,{status:'selected'},409);
    await post(`${seekerPath}/accommodations`,applicant,{category:'written',details:'Written questions',share:false},400);
    assert.deepEqual((await get(providerPath,owner)).data.accommodations,[]);
    await post(`${seekerPath}/accommodations`,applicant,{category:'written',details:'Written questions',share:true});
    const requestId=(await get(providerPath,owner)).data.accommodations[0].id;
    await patch(`/employer/accommodations/${requestId}`,outsiderProvider.cookie,{status:'accepted'},404);
    await patch(`/employer/accommodations/${requestId}`,owner,{status:'accepted',note:'We will supply written questions.'});
    assert.equal((await detail()).accommodations[0].status,'accepted');
    await post(`${seekerPath}/accommodations`,applicant,{category:'extra_time',share:true});
    const [additional] = (await get(providerPath,owner)).data.accommodations.filter(item=>item.category==='extra_time');
    await patch(`/employer/accommodations/${additional.id}`,owner,{status:'declined',note:'Extra time is unavailable.'});
    assert.equal((await detail()).application.status,'submitted');
    for (const status of ['under_review','shortlisted']) await patch(`${providerPath}/status`,owner,{status});
    const interview={starts_at:new Date(Date.now()+86400000).toISOString(),time_zone:'Asia/Kolkata',
      interview_type:'telephone',instructions:'We will call at the agreed number.',arrangements:'Send written questions in advance.'};
    await post(`${providerPath}/interview`,owner,{...interview,time_zone:'Nonexistent/Zone'},400);
    await post(`${providerPath}/interview`,owner,interview);
    assert.equal((await detail()).interview.time_zone,'Asia/Kolkata');
    await post(`${seekerPath}/reschedule`,applicant,{message:'An hour later would help.'});
    assert.equal((await get(providerPath,owner)).data.interview.reschedule_message,'An hour later would help.');
    await patch(`${providerPath}/interview`,owner,{...interview,starts_at:new Date(Date.now()+2*86400000).toISOString()});
    assert.equal((await detail()).interview.reschedule_message,null);
    await patch(`${providerPath}/interview`,owner,{cancel:true});
    assert.equal((await detail()).interview.status,'cancelled');
    await post(`${providerPath}/interview`,owner,interview);
    for (const status of ['selected','offered']) await patch(`${providerPath}/status`,owner,{status,...(status==='offered'?{offer_terms:'Two supervised shifts.'}:{})});
    assert.equal((await get(opening,applicant)).data.job.vacancies,2);
    await post(`${seekerPath}/offer-response`,applicant,{decision:'accept',confirm:true});
    assert.equal((await get(opening,applicant)).data.job.vacancies,1);
    assert.equal((await detail()).application.status,'offer_accepted');
    const providerAnalytics=(await get('/employer/analytics?job='+job,owner)).data;
    assert.equal(providerAnalytics.accepted,1);
    assert.equal(providerAnalytics.vacancies,1);
    assert.equal(providerAnalytics.acceptance_rate,100);
    assert.equal((await get('/seeker/analytics',applicant)).data.statuses.offer_accepted,1);
    assert.equal((await get('/admin/analytics',admin)).data.accepted,1);
    await post(`${seekerPath}/offer-response`,applicant,{decision:'accept',confirm:true},409);

    const offered = [];
    for (const user of [second,third,withdrawing]) {
      const ownProfile = (await get(`${opening}/application-preview`,user.cookie)).data;
      const result=await post(`${opening}/applications`,user.cookie,{version:ownProfile.version,confirm:true},201);
      const own = result.data.id;
      if(user===withdrawing) {
        await post(`/seeker/applications/${own}/withdraw`,user.cookie,{confirm:true,note:'Unable to attend.'});
        assert.ok((await get(`/seeker/applications/${own}`,user.cookie)).data.history.some(event=>event.status==='withdrawn'));
      } else {
        for(const status of ['under_review','shortlisted','selected','offered'])
          await patch(`/employer/applications/${own}/status`,owner,{status,...(status==='offered'?{offer_terms:'Part-time offer.'}:{})});
        offered.push({path:`/seeker/applications/${own}/offer-response`,cookie:user.cookie});
      }
    }

    const raced=await Promise.all(offered.map(offer=>post(offer.path,offer.cookie,{decision:'accept',confirm:true},null)));
    assert.deepEqual(raced.map(result=>result.status).sort(),[204,409]);
    const { rows:[capacity] }=await db.query('SELECT vacancies FROM inclusive_jobs.jobs WHERE id=$1',[job]);
    assert.equal(capacity.vacancies,0);
    await get(opening,applicant,404);
    await post(offered[raced.findIndex(result=>result.status===409)].path,
      offered[raced.findIndex(result=>result.status===409)].cookie,{decision:'decline',confirm:true});
    await post(`/employer/jobs/${job}/close`,owner,{},200);
    await post(`${opening}/applications`,withdrawing.cookie,{version:profile.version,confirm:true},409);

    const received=(await get('/notifications',owner)).data;
    assert.ok(received.notifications.some(item=>item.event_type==='application_received'));
    assert.ok(received.notifications.some(item=>item.event_type==='offer_responded'));
    assert.ok(received.notifications.some(item=>item.event_type==='accommodation_requested'));
    assert.ok(received.notifications.some(item=>item.event_type==='application_withdrawn'));
    const notifications=(await get('/notifications',applicant)).data;
    assert.ok(notifications.notifications.some(item=>item.event_type==='interview_updated'));
    assert.ok(notifications.notifications.some(item=>item.event_type==='offer_received'));
    const noteId=notifications.notifications[0].id;
    await patch(`/notifications/${noteId}/read`,owner,{},404);
    await patch(`/notifications/${noteId}/read`,applicant);
    await post('/notifications/read-all',applicant);
    assert.equal((await get('/notifications',applicant)).data.unread,0);
    await post(`/applications/${id}/report`,applicant,{reason:'privacy'});
    const [report]=(await get('/admin/recruitment-reports',admin)).data.reports;
    assert.deepEqual(Object.keys(report).sort(),['application_id','created_at','id','reason','status']);
    await patch(`/admin/recruitment-reports/${report.id}`,admin,{status:'resolved'});
  } finally { await cleanup(); }
});
