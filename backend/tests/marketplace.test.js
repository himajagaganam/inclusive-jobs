import assert from 'node:assert/strict';
import test from 'node:test';
import { providerTypes } from '../../shared/marketplace.mjs';
import { validateRegistration } from '../src/utils/auth-validation.js';

const base = {
  fullName: 'Example Account Holder',
  email: 'provider@example.invalid',
  password: 'ExampleTestOnly9!',
};

test('registration accepts each provider type under its existing authorized role', () => {
  for (const [providerType, label] of Object.entries(providerTypes)) {
    const optionalName = ['individual', 'household', 'freelance_client'].includes(providerType);
    const result = validateRegistration({
      ...base, role: providerType === 'ngo' ? 'ngo' : 'employer', providerType,
      organizationName: optionalName ? undefined : 'Example Public Provider',
    });
    assert.equal(result.value.providerType, providerType);
    assert.equal(result.value.organizationName, optionalName ? label : 'Example Public Provider');
  }
});

test('provider metadata cannot change role or bypass private-field validation', () => {
  const invalid = [
    { role: 'seeker', providerType: 'household' },
    { role: 'ngo', providerType: 'company' },
    { role: 'employer', providerType: 'ngo' },
    { role: 'employer', providerType: 'not-a-type' },
    { role: 'employer', providerType: 'individual', privateContactEmail: 'bad' },
    { role: 'employer', providerType: 'household', privateContactEmail: false },
    { role: 'employer', providerType: 'company' },
    { role: 'admin', providerType: 'individual' },
  ];
  for (const fields of invalid) assert.ok(validateRegistration({ ...base, ...fields }).error);
});
