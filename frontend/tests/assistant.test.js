import assert from 'node:assert/strict';
import test from 'node:test';
import { readLocale, writeLocale, localeRegistry, labelFallback } from '../src/i18n/locales.js';
import { defaults, readPreferences, accessibilityStorageKey, nextTextSize, writePreferences, updatePreference } from '../src/context/accessibilityPreferences.js';
import { availableCommands, commandPlan, recognizeCommand } from '../src/services/assistantCommands.js';

test('only the three approved interface locales can be persisted', () => {
  assert.deepEqual(Object.keys(localeRegistry), ['en-IN','te-IN','hi-IN']);
  const storage = { code:'te', getItem(){return this.code;}, setItem(key, value){this.code = value;} };
  assert.equal(readLocale(storage),'te-IN');
  assert.equal(writeLocale(storage,'fr-FR'),false);
  assert.equal(writeLocale(storage,'hi-IN'),true);
  assert.equal(storage.code,'hi-IN');
  assert.equal(labelFallback('en-IN','Example'), 'Example');
  assert.equal(labelFallback('te-IN','Example'), localeRegistry['te-IN'].missing + ': Example');
  assert.equal(labelFallback('hi-IN','Example'), localeRegistry['hi-IN'].missing + ': Example');
});

test('every example parses in its interface language, including cities and training', () => {
  for (const locale of Object.keys(localeRegistry)) {
    const examples = availableCommands(locale);
    for (const example of examples) assert.notEqual(recognizeCommand(example,locale).intent,'unknown',example);
    assert.deepEqual(recognizeCommand(examples[0],locale).params,{category:'household'});
    assert.equal(recognizeCommand(examples[1],locale).params.location.toLowerCase(),'hyderabad');
    assert.deepEqual(recognizeCommand(examples[2],locale).params,{category:'arts'});
    assert.deepEqual(recognizeCommand(examples[3],locale).params,{q:'waiter'});
    assert.deepEqual(recognizeCommand(examples[4],locale).params,{mode:'remote'});
    assert.deepEqual(recognizeCommand(examples[5],locale).params,{education:'none'});
    assert.deepEqual(recognizeCommand(examples[6],locale).params,{feature:'Wheelchair access'});
    assert.deepEqual(recognizeCommand(examples[7],locale).params,{type:'part_time'});
    assert.deepEqual(recognizeCommand(examples[8],locale).params,{training:'yes'});
  }
});

test('assistant plans keep private routing role-bound and cannot submit applications', () => {
  const intent = value => recognizeCommand(value,'en-IN');
  const seeker = {role:'seeker',path:'/jobs/42'};
  assert.deepEqual(commandPlan(intent('apply for this job'),seeker),{path:'/jobs/42/apply'});
  assert.deepEqual(commandPlan(intent('check my application status'),seeker),{resource:'/seeker/applications'});
  assert.ok(commandPlan(intent('check my application status'),{...seeker,role:'ngo'}).error);
  assert.ok(commandPlan(intent('submit my application'),seeker).error);
  assert.ok(commandPlan(intent('open https://example.test'),seeker).error);
  for (const [locale, phrase] of [
    ['en-IN','Find jobs matching my skills'],
    ['te-IN','నా ఉద్యోగ సిఫార్సులు తెరవండి'],
    ['hi-IN','मेरी नौकरी की सिफारिशें खोलें'],
  ]) {
    const command = recognizeCommand(phrase,locale);
    assert.deepEqual(commandPlan(command,seeker),{path:'/seeker/dashboard?view=recommendations'});
    assert.ok(commandPlan(command,{...seeker,role:'employer'}).error);
  }
  assert.deepEqual(commandPlan(intent('Explain why this job is recommended'),seeker),
    {explanation:'/seeker/recommendations/42/explanation'});
});

test('text size and independent spacing can persist together and legacy spacing migrates', () => {
  const stored = {getItem:key => key === accessibilityStorageKey ? JSON.stringify({textSize:200,theme:'contrast',letterSpacing:'wide',wordSpacing:'relaxed'}) : null};
  const preferences = readPreferences(stored);
  assert.equal(preferences.textSize,200);
  assert.equal(preferences.letterSpacing,'wide');
  assert.equal(preferences.wordSpacing,'relaxed');
  assert.equal(nextTextSize(200,1),200);
  assert.equal(nextTextSize(100,-1),100);
  assert.equal(readPreferences({getItem:()=>JSON.stringify({spacing:'wide'})}).wordSpacing,'wide');
  assert.deepEqual(readPreferences({getItem:()=>'{'}),defaults);
  assert.equal(updatePreference(preferences,'textSize',500),preferences);
  const resetStore = { setItem(key, value){this[key]=value;}, getItem(key){return this[key];} };
  writePreferences(resetStore, defaults);
  assert.deepEqual(readPreferences(resetStore),defaults);
});
