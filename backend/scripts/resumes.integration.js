import test from 'node:test';
import assert from 'node:assert/strict';
import { recruitmentFixture } from './support/recruitment-fixture.js';
import { emptyResume } from '../../shared/resumes.mjs';

test('resume drafts persist and stay private across independent seeker sessions',async()=>{
  const {base,password,cleanup}=await recruitmentFixture();
  try {
    async function request(path,{method='GET',body,cookie,status=200,origin='http://127.0.0.1:5173'}={}){
      const headers={Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})};
      const response=await fetch(base+path,{method,headers,body:body&&JSON.stringify(body)});
      const data=response.status===204?null:await response.json();
      assert.equal(response.status,status,method+' '+path+' '+(data?.error??''));
      return { data,cookie:response.headers.get('set-cookie')?.split(';')[0] };
    }
    const signup=(email,role='seeker')=>request('/auth/register',{method:'POST',status:201,body:{
      fullName:'Fixture user',email,password,role,...(role==='employer'?{providerType:'individual'}:{})
    }});
    let owner=(await signup('resume-owner@example.invalid')).cookie;
    const other=(await signup('resume-other@example.invalid')).cookie;
    const employer=(await signup('resume-employer@example.invalid','employer')).cookie;
    const route='/seeker/resumes';
    await request(route,{status:401});
    await request(route,{cookie:employer,status:403});
    await request(route,{method:'POST',body:emptyResume('Blocked','en-IN'),cookie:owner,origin:'https://untrusted.invalid',status:403});
    const examples=[
      {title:'Fresher',language:'en-IN',template:'classic',content:{personal:{name:'Fixture fresher'},summary:'Seeking first work opportunity.'}},
      {title:'Housekeeping',language:'te-IN',template:'skills',content:{personal:{name:'సుజాత'},skills:{practical:'గృహ నిర్వహణ'}}},
      {title:'Music',language:'hi-IN',template:'modern',content:{skills:{artistic:'संगीत और गायन'}}},
      {title:'Technical',language:'en-IN',template:'classic',content:{skills:{technical:'JavaScript'},extra:{projects:'Built a portfolio'}}},
    ];
    const created=[];
    for(const body of examples) created.push((await request(route,{method:'POST',cookie:owner,body,status:201})).data.resume);
    assert.equal((await request(route,{cookie:owner})).data.resumes.length,4);
    assert.equal((await request(route,{cookie:other})).data.resumes.length,0);
    const item=route+'/'+created[0].id;
    for(const method of ['GET','PATCH','DELETE']) await request(item,{method,cookie:other,status:404,
      body:method==='PATCH'?{...examples[0],version:1}:method==='DELETE'?{confirm:true}:undefined});
    const changed=(await request(item,{method:'PATCH',cookie:owner,body:{...examples[0],template:'modern',version:1}})).data.resume;
    assert.equal(changed.content.summary,examples[0].content.summary);
    assert.equal(changed.template,'modern');
    await request(item,{method:'PATCH',cookie:owner,body:{...examples[0],version:1},status:409});
    await request('/auth/logout',{method:'POST',cookie:owner,body:{},status:204});
    owner=(await request('/auth/login',{method:'POST',body:{email:'resume-owner@example.invalid',password}})).cookie;
    assert.equal((await request(item,{cookie:owner})).data.resume.version,2);
    await request(item,{method:'DELETE',cookie:owner,body:{confirm:false},status:400});
    await request(item,{method:'DELETE',cookie:owner,body:{confirm:true},status:204});
    await request(item,{cookie:owner,status:404});
  } finally { await cleanup(); }
});
