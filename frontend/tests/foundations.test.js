import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, providerTypes, educationLevels, availabilityLabels } from '../../shared/marketplace.mjs';
import { accommodationStatuses, accommodationTypes, applicationStatuses, recruitmentEvents } from '../../shared/recruitment.mjs';
import { resources } from '../src/i18n/resources.js';
import { describeJobTranslation } from '../src/services/jobTranslation.js';
import { matchingVoice, recognitionConstructor } from '../src/services/voice.js';

test('all supported locale resources include marketplace and recruitment labels and retain interpolation parameters', () => {
  const english = resources.en.translation;
  for (const dictionary of [categories, providerTypes, educationLevels, availabilityLabels,
    accommodationStatuses, accommodationTypes, applicationStatuses, recruitmentEvents]) {
    for (const label of Object.values(dictionary)) assert.equal(english[label], label);
  }
  for (const locale of ['te', 'hi']) {
    const translations = resources[locale].translation;
    assert.deepEqual(Object.keys(translations), Object.keys(english));
    for (const [key, text] of Object.entries(translations)) {
      assert.ok(text?.trim(), `Missing ${locale}: ${key}`);
      const parameters = string => [...string.matchAll(/\{\{[^}]+\}\}/g)].map(match => match[0]).sort();
      assert.deepEqual(parameters(text), parameters(key), key);
    }
  }
});

test('listing translation reports unavailable and keeps original employer text', () => {
  const job = { content_language: 'hi', title: 'सहायक', description: 'मूल विवरण' };
  assert.equal(describeJobTranslation(job, 'hi').status, 'original');
  assert.equal(describeJobTranslation(job, 'te').status, 'unavailable');
  assert.equal(describeJobTranslation(job, 'te').fields.description, job.description);
});

test('speech detection supports prefixed recognition and checks installed voice languages', () => {
  const recognition = function Recognition() {};
  assert.equal(recognitionConstructor({ webkitSpeechRecognition: recognition }), recognition);
  assert.equal(recognitionConstructor({}), undefined);
  const browser = { speechSynthesis: { getVoices: () => [{ lang: 'en-GB' }, { lang: 'en-IN' }] } };
  assert.equal(matchingVoice('en-IN', browser).lang, 'en-IN');
  assert.equal(matchingVoice('en-US', browser).lang, 'en-GB');
  assert.equal(matchingVoice('te-IN', browser), undefined);
});
