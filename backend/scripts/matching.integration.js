import assert from 'node:assert/strict';
import test from 'node:test';
import { recruitmentFixture } from './support/recruitment-fixture.js';

test('six professions, eligibility, private explanations and job analytics use PostgreSQL', async () => {
  const { db, cleanup, password, email, base } = await recruitmentFixture();
  try {
    async function request(path, { cookie, method='GET', body, status=200 }={}) {
      const headers = { Origin:'http://127.0.0.1:5173', 'Content-Type':'application/json' };
      if (cookie) headers.Cookie = cookie;
      const response = await fetch(base+path,{method,headers,body:body && JSON.stringify(body)});
      const data = response.status===204 ? null : await response.json();
      assert.equal(response.status,status,method+' '+path+' '+(data?.error ?? ''));
      return { data, cookie:response.headers.get('set-cookie')?.split(';')[0] };
    }
    const post = (path, body, status) => request(path,{method:'POST',body,status});
    const provider = await post('/auth/register',{role:'employer',providerType:'individual',fullName:'Job provider',email:'provider@example.invalid',password},201);
    const seeker = await post('/auth/register',{role:'seeker',fullName:'Job seeker',email:'seeker@example.invalid',password},201);
    const admin = await post('/auth/login',{email,password},200);
    const organization = provider.data.user.organization.id;
    await request('/admin/providers/'+organization+'/verification',{method:'POST',cookie:admin.cookie,body:{decision:'approve'},status:204});
    const samples = [
      ['arts','Music teacher','Music teaching','संगीत'],
      ['household','Housekeeping assistant','Cleaning rooms','శుభ్రపరచడం'],
      ['hospitality','Kitchen assistant','Cooking meals','खाना बनाना'],
      ['crafts','Alterations assistant','Stitching garments','కుట్టు'],
      ['retail','Shop assistant','Customer service','ग्राहक सेवा'],
      ['technology','Software developer','Programming applications','ప్రోగ్రామింగ్'],
    ];
    async function insert(category,title,responsibilities,state='published',eligible=true,demo=false) {
      const { rows:[job] } = await db.query(`INSERT INTO inclusive_jobs.jobs
        (organization_id,slug,title,description,location,work_mode,employment_type,publication_status,
         published_at,category,education_level,responsibilities,vacancies,application_deadline,is_demo)
        VALUES ($1,$2,$2,$3,'Hyderabad','on_site','part_time',$4,now(),$5,'none',$3,2,
        CASE WHEN $6 THEN now()+interval '2 days' ELSE now()-interval '1 day' END,$7) RETURNING id`,
        [organization,title,responsibilities,state,category,eligible,demo]);
      return job.id;
    }
    for (const [category,title,responsibilities] of samples) await insert(category,title,responsibilities);
    const closed = await insert('arts','Closed music role','Music','closed');
    const expired = await insert('arts','Expired music role','Music','published',false);
    const paused = await insert('arts','Paused music role','Music','paused');
    const filled = await insert('arts','Filled music role','Music');
    await db.query('UPDATE inclusive_jobs.jobs SET vacancies=0 WHERE id=$1',[filled]);
    const list = () => request('/seeker/recommendations?limit=6',{cookie:seeker.cookie});
    const cold = (await list()).data;
    assert.equal(cold.total,6);
    assert.ok(cold.items.every(item=>item.score===null));
    for (const [category,title,,skill] of samples) {
      await request('/seeker/profile',{cookie:seeker.cookie,method:'PUT',body:{
        full_name:'Job seeker',skills:[skill],preferred_categories:[category],preferred_locations:['హైదరాబాద్'],
        employment_preferences:'अंशकालिक',matching_facilities:['Wheelchair access'],accessibility_needs:'private note',
      }});
      const { data:result } = await list();
      assert.equal(result.items[0].job.title,title);
      assert.equal(result.items[0].score,100);
      assert.equal(result.items[0].facilityMatches[0].status,'unknown');
      assert.equal(JSON.stringify(result).includes('private note'),false);
      assert.ok(result.items.some(item=>item.score<100));
    }
    for (const id of [closed,expired,paused,filled]) await request('/seeker/recommendations/'+id+'/explanation',{cookie:seeker.cookie,status:404});
    const newId = await insert('technology','New software role','Programming development');
    await db.query(`INSERT INTO inclusive_jobs.job_accessibility_features(job_id,feature_id,status)
      SELECT $1,id,'confirmed' FROM inclusive_jobs.accessibility_features WHERE name='Wheelchair access'`,[newId]);
    const next=(await list()).data.items.find(item=>item.job.id===newId);
    assert.equal(next.facilityMatches[0].status,'confirmed');
    assert.equal(next.score,100);
    assert.deepEqual((await request('/seeker/recommendations/'+newId+'/explanation',{cookie:seeker.cookie})).data,next);
    await request('/seeker/recommendations/'+newId+'/explanation',{cookie:provider.cookie,status:403});
    const lower=(await list()).data.items.find(item=>item.score<100).job.id;
    await request('/jobs/'+lower);
    const demo = await insert('arts','Fictional music listing','Music','published',true,true);
    const {data:adminStats}=await request('/admin/analytics',{cookie:admin.cookie});
    assert.equal(adminStats.published,7);
    assert.equal(adminStats.demo_jobs,1);
    assert.equal(adminStats.locations[0].count,7);
    assert.equal(adminStats.applications,0);
    assert.equal((await request('/employer/analytics?job='+demo,{cookie:provider.cookie})).data.vacancies,2);
  } finally { await cleanup(); }
});
