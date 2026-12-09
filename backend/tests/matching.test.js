import assert from 'node:assert/strict';
import test from 'node:test';
import { rankJobs, scoreJob, weights } from '../src/services/matching.js';

const job = {id:1, published_at:'2026-11-01', title:'Community assistant', category:'arts', location:'Hyderabad',
  responsibilities:'Lead music teaching sessions', required_skills:['Music'], employment_type:'part_time',
  education_level:'none', min_years_experience:0, accessibility_features:[{name:'Wheelchair access', status:'confirmed'}]};

test('weighted score normalizes over only applicable profile and listing factors', () => {
  assert.equal(Object.values(weights).reduce((a,b)=>a+b),100);
  assert.deepEqual(scoreJob({},job),{score:null,factors:[],facilityMatches:[]});
  const result = scoreJob({skills:['singing'],preferred_categories:['arts'],preferred_locations:['Pune']},job);
  assert.equal(result.score,77);
  assert.deepEqual(result.factors.map(f=>f.state),['match','match','conflict']);
});

test('multilingual synonyms, responsibilities and location influence ranking', () => {
  const generic = {...job,id:2,category:'crafts',title:'Tailor',responsibilities:'Stitching',required_skills:[],location:'Pune'};
  assert.equal(rankJobs({skills:['గానం','संगीत'],preferred_locations:['హైదరాబాద్']},[generic,job])[0].job.id,1);
  assert.equal(rankJobs({vocational_skills:['కుట్టు']},[generic,job])[0].job.id,2);
  assert.equal(scoreJob({skills:['MUSIC TEACHING']},{...job,required_skills:[]}).score,100);
  assert.equal(scoreJob({employment_preferences:'अंशकालिक'},job).score,100);
  assert.equal(scoreJob({employment_preferences:'full time'},job).score,0);
});

test('education, experience and facilities express compatibility without filtering', () => {
  const profile = {skills:['music'],education_level:'none',experience_years:0,matching_facilities:['Wheelchair access'],
    accessibility_needs:'private text never used'};
  assert.equal(scoreJob(profile,job).score,100);
  assert.equal(scoreJob({...profile,matching_facilities:['व्हीलचेयर से पहुँच']},job).facilityMatches[0].status,'confirmed');
  const unknown = scoreJob(profile,{...job,accessibility_features:[]});
  assert.equal(unknown.score,100);
  assert.equal(unknown.facilityMatches[0].status,'unknown');
  const unavailable = scoreJob(profile,{...job,education_level:'higher',min_years_experience:3,
    accessibility_features:[{name:'Wheelchair access',status:'unavailable'}]});
  assert.equal(unavailable.score,55);
  assert.equal(unavailable.facilityMatches[0].status,'unavailable');
  assert.equal(JSON.stringify(unavailable).includes('private text'),false);
});

test('ties sort by latest publication and then descending job ID', () => {
  assert.deepEqual(rankJobs({},[job,{...job,id:2},{...job,id:3,published_at:'2026-01-01'}]).map(item=>item.job.id),[2,1,3]);
});
