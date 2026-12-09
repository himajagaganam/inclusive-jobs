import { providerTypes } from '../../../shared/marketplace.mjs';

export const roles = ['seeker', 'employer', 'ngo', 'admin'];
const publicRoles = roles.filter(role => role !== 'admin');
const control = /[\u0000-\u001f\u007f]/u;

function cleanText(value, maxLength) {
  if (typeof value !== 'string' || control.test(value)) return undefined;
  const trimmed = value.trim();
  return trimmed && [...trimmed].length <= maxLength ? trimmed : undefined;
}

function normalizeEmail(value) {
  const email = cleanText(value, 254)?.toLowerCase();
  if (!email || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) return undefined;
  const [local, domain] = email.split('@');
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return undefined;
  if (domain.split('.').some(label => label.length > 63 || label.startsWith('-') || label.endsWith('-'))) return undefined;
  return email;
}

function validPassword(value) {
  return typeof value === 'string' && !control.test(value)
    && Buffer.byteLength(value, 'utf8') <= 72 && value.length > 0;
}

function acceptsKeys(body, keys) {
  return body && typeof body === 'object' && !Array.isArray(body)
    && Object.keys(body).every(key => keys.includes(key));
}

export function validateRegistration(body) {
  const providerFields = ['organizationName', 'providerType', 'privateContactEmail', 'providerCity', 'providerDescription'];
  if (!acceptsKeys(body, ['fullName', 'email', 'password', 'role', ...providerFields])) {
    return { error: 'Invalid registration fields.' };
  }
  const { password, role } = body;
  const fullName = cleanText(body.fullName, 120);
  const email = normalizeEmail(body.email);
  if (!fullName) return { error: 'Enter a full name of up to 120 characters.' };
  if (!email) return { error: 'Enter a valid email address.' };
  if (!validPassword(password) || [...password].length < 12
    || !/\p{L}/u.test(password) || !/[\p{N}\p{P}\p{S}]/u.test(password)) {
    return { error: 'Use at least 12 characters, at most 72 UTF-8 bytes, with a letter and a number or symbol.' };
  }
  if (!publicRoles.includes(role)) return { error: 'Select seeker, employer, or NGO.' };
  if (role === 'seeker') {
    if (providerFields.some(key => body[key] !== undefined)) {
      return { error: 'Provider fields are only for job providers and NGOs.' };
    }
    return { value: { fullName, email, password, role } };
  }

  const providerType = body.providerType ?? (role === 'ngo' ? 'ngo' : 'company');
  if (!Object.hasOwn(providerTypes, providerType) || (role === 'ngo') !== (providerType === 'ngo')) {
    return { error: 'Select a valid job provider type.' };
  }
  const optionalName = ['individual', 'household', 'freelance_client'].includes(providerType);
  const organizationName = cleanText(body.organizationName, 160);
  const emptyName = body.organizationName === undefined || body.organizationName === '';
  if (!organizationName && (!optionalName || !emptyName)) {
    return { error: 'Enter a provider display name of up to 160 characters.' };
  }
  const emptyContact = body.privateContactEmail === undefined || body.privateContactEmail === '';
  const privateContactEmail = emptyContact ? null : normalizeEmail(body.privateContactEmail);
  if (!emptyContact && !privateContactEmail) return { error: 'Enter a valid private contact email.' };
  const providerCity = cleanText(body.providerCity, 100) ?? null;
  const providerDescription = cleanText(body.providerDescription, 1200) ?? null;
  if ((body.providerCity != null && body.providerCity !== '' && !providerCity)
    || (body.providerDescription != null && body.providerDescription !== '' && !providerDescription)) {
    return { error: 'Check the provider city and description.' };
  }
  return { value: { fullName, email, password, role, organizationName: organizationName ?? providerTypes[providerType], providerType, privateContactEmail, providerCity, providerDescription } };
}

export function validateLogin(body) {
  if (!acceptsKeys(body, ['email', 'password'])) return { error: 'Invalid login fields.' };
  const email = normalizeEmail(body.email);
  if (!email || !validPassword(body.password)) return { error: 'Enter a valid email and password.' };
  return { value: { email, password: body.password } };
}
