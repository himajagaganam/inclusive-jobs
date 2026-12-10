import test from 'node:test';
import assert from 'node:assert/strict';
import { validateResume } from '../src/services/resumes.js';
import { draftFromProfile, emptyResume } from '../../shared/resumes.mjs';

test('only explicitly allowed profile data is available for import',()=>{
  const imported=draftFromProfile({
    full_name:'Example candidate',city:'Kochi',skills:['Scheduling'],artistic_talents:['Singing'],
    experience:'Informal music tutoring',accessibility_needs:'private',diagnosis:'private',
    contact:'private phone',address:'private residence',accommodations:[{text:'private'}],
  },'candidate@example.invalid');
  assert.equal(imported.personal.email,'candidate@example.invalid');
  assert.equal(imported.skills.artistic,'Singing');
  assert.equal(imported.experience[0].responsibilities,'Informal music tutoring');
  assert.doesNotMatch(JSON.stringify(imported),/private/);
});

test('draft validation accepts optional sections and independent languages, rejects private fields and unsafe links',()=>{
  const draft=emptyResume('Storyteller','te-IN');
  assert.deepEqual(validateResume(draft).content.education,[]);
  assert.throws(()=>validateResume({...draft,language:'fr-FR'}));
  assert.throws(()=>validateResume({...draft,content:{...draft.content,personal:{link:'javascript:alert(1)'}}}),/HTTPS/);
  assert.throws(()=>validateResume({...draft,content:{...draft.content,personal:{diagnosis:'sensitive'}}}));
  assert.throws(()=>validateResume({...draft,content:{...draft.content,experience:Array.from({length:13},()=>({role:'Work'}))}}),/twelve/);
  assert.throws(()=>validateResume(draft,true));
  assert.equal(validateResume({...draft,version:2},true).version,2);
});
