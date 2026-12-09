import { categories, educationLevels, payPeriods, providerTypes } from '../../../shared/marketplace.mjs';

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, message = 'Check the submitted fields.', status = 400) {
  if (!condition) throw new RequestError(status, message);
}

export function allowedFields(body, keys) {
  check(body && typeof body === 'object' && !Array.isArray(body)
    && Object.keys(body).every(key => keys.includes(key)));
}

export function text(value, max, required = false) {
  if (value == null || value === '') {
    check(!required, 'Complete the required fields.');
    return null;
  }
  check(typeof value === 'string' && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value));
  const normalized = value.trim();
  check(normalized.length <= max && (!required || Boolean(normalized)), 'Check the text field lengths.');
  return normalized || null;
}

export function choice(value, values) {
  check(typeof value === 'string' && values.includes(value), 'Choose a valid option.');
  return value;
}

const integer = (value, max) => {
  check(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max, 'Enter valid whole numbers.');
  return value;
};
const optionalInteger = (value, max) => value == null ? null : integer(value, max);
const optionalBoolean = value => {
  check(value == null || typeof value === 'boolean', 'Choose a valid option.');
  return value ?? null;
};
const list = (value, max = 20, length = 80) => {
  check(Array.isArray(value) && value.length <= max, 'Enter fewer list items.');
  return [...new Set(value.map(item => text(item, length, true)))];
};
const employmentTypes = ['full_time', 'part_time', 'contract', 'internship', 'temporary', 'freelance', 'apprenticeship'];
export const jobFields = [
  'title', 'category', 'custom_category', 'description', 'responsibilities', 'qualifications',
  'education_level', 'min_years_experience', 'training_available', 'location', 'employment_type',
  'work_mode', 'salary_min', 'salary_max', 'salary_currency', 'salary_frequency', 'vacancies',
  'application_deadline', 'work_schedule', 'accommodation_available', 'content_language',
  'required_skills', 'accessibility_features',
];

export function validateJob(body) {
  allowedFields(body, jobFields);
  const salaryMin = optionalInteger(body.salary_min, 1_000_000_000);
  const salaryMax = optionalInteger(body.salary_max, 1_000_000_000);
  const hasSalary = salaryMin !== null || salaryMax !== null;
  check(!hasSalary || (salaryMin !== null && salaryMax !== null && salaryMin <= salaryMax), 'Enter a complete salary range in ascending order.');
  const salaryCurrency = hasSalary ? (body.salary_currency ?? 'INR') : null;
  if (hasSalary) check(typeof salaryCurrency === 'string' && /^[A-Z]{3}$/.test(salaryCurrency), 'Enter a valid currency code.');
  let deadline = null;
  if (body.application_deadline) {
    check(typeof body.application_deadline === 'string' || body.application_deadline instanceof Date);
    const date = new Date(body.application_deadline);
    check(Number.isFinite(date.valueOf()) && date.getUTCFullYear() >= 2000 && date.getUTCFullYear() <= 2100, 'Enter a valid application deadline.');
    deadline = date.toISOString();
  }
  const features = body.accessibility_features ?? [];
  check(Array.isArray(features) && features.length <= 30, 'Enter fewer accessibility facilities.');
  const accessibilityFeatures = features.map(feature => {
    allowedFields(feature, ['id', 'status']);
    const id = integer(feature.id, 2147483647);
    check(id > 0);
    return { id, status: choice(feature.status, ['confirmed', 'unavailable', 'unknown']) };
  });
  check(new Set(accessibilityFeatures.map(feature => feature.id)).size === accessibilityFeatures.length, 'Use each accessibility facility once.');
  return {
    title: text(body.title, 120, true), category: choice(body.category ?? 'other', Object.keys(categories)),
    custom_category: text(body.custom_category, 100), description: text(body.description, 4000, true),
    responsibilities: text(body.responsibilities, 2000), qualifications: text(body.qualifications, 1200),
    education_level: choice(body.education_level ?? 'unspecified', Object.keys(educationLevels)),
    min_years_experience: integer(body.min_years_experience ?? 0, 80), training_available: optionalBoolean(body.training_available),
    location: text(body.location, 100, true), employment_type: choice(body.employment_type ?? 'full_time', employmentTypes),
    work_mode: choice(body.work_mode ?? 'on_site', ['on_site', 'hybrid', 'remote']),
    salary_min: salaryMin, salary_max: salaryMax, salary_currency: salaryCurrency,
    salary_frequency: hasSalary ? choice(body.salary_frequency, Object.keys(payPeriods)) : null,
    vacancies: optionalInteger(body.vacancies, 10000), application_deadline: deadline,
    work_schedule: text(body.work_schedule, 180), accommodation_available: optionalBoolean(body.accommodation_available),
    content_language: choice(body.content_language ?? 'en', ['en', 'te', 'hi']),
    required_skills: list(body.required_skills ?? []), accessibility_features: accessibilityFeatures,
  };
}

export function validateProfile(body) {
  const textFields = ['experience', 'interests', 'employment_preferences', 'work_schedule', 'accessibility_needs'];
  const listFields = ['skills', 'vocational_skills', 'artistic_talents', 'preferred_categories', 'preferred_locations', 'matching_facilities'];
  allowedFields(body, ['full_name', 'city', 'contact', 'education_level', 'experience_years', 'preferred_work_mode', ...textFields, ...listFields]);
  const details = {
    contact: text(body.contact, 160), education_level: choice(body.education_level ?? 'unspecified', Object.keys(educationLevels)),
  };
  details.experience_years = optionalInteger(body.experience_years, 80);
  details.preferred_work_mode = body.preferred_work_mode ? choice(body.preferred_work_mode, ['on_site','hybrid','remote']) : null;
  for (const key of textFields) details[key] = text(body[key], 1200);
  for (const key of listFields) details[key] = list(body[key] ?? []);
  check(details.preferred_categories.every(key => Object.hasOwn(categories, key)), 'Choose a valid option.');
  return { fullName: text(body.full_name, 120, true), city: text(body.city, 100), details };
}

export function validateProvider(body, role) {
  allowedFields(body, ['name', 'city', 'description', 'private_contact_email', 'provider_type']);
  const providerType = choice(body.provider_type, Object.keys(providerTypes).filter(key => (key === 'ngo') === (role === 'ngo')));
  const email = text(body.private_contact_email, 254)?.toLowerCase() ?? null;
  check(email === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid private contact email.');
  return [text(body.name, 160, true), text(body.city, 100), text(body.description, 1200), email, providerType];
}
