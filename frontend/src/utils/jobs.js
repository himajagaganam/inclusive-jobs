const modes = { remote: 'Remote', hybrid: 'Hybrid', on_site: 'On-site', onsite: 'On-site' };
const types = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', temporary: 'Temporary', freelance: 'Freelance', apprenticeship: 'Apprenticeship' };

export const workMode = value => modes[value] || value?.replaceAll('_', ' ');
export const employmentType = value => types[value] || value?.replaceAll('_', ' ');
export const verificationLabels = { verified: 'Verified', pending: 'Verification pending', rejected: 'Verification declined', unverified: 'Unverified' };
const knownFacilities = new Set(['Wheelchair access', 'Accessible restrooms', 'Assistive technology', 'Flexible working hours', 'Remote work', 'Screen reader compatibility', 'Sign language assistance', 'Quiet workspace']);
export const facilityName = (value, t) => knownFacilities.has(value) ? t(value) : value;
export const isDemo = job => job.is_demo || /\(fictional demo\)$/i.test(job.organization.name);
export const jobLocation = (value, t) => ['Remote','Not specified'].includes(value) ? t(value) : value;
export const confirmedFeatures = job => (job.accessibility_features ?? []).filter(feature => feature.status === 'confirmed');

export function salaryRange(job, language) {
  if (job.salary_min == null || job.salary_max == null || !job.salary_currency) return null;
  const currency = new Intl.NumberFormat(language, {
    style: 'currency', currency: job.salary_currency, maximumFractionDigits: 0,
  });
  return `${currency.format(job.salary_min)} – ${currency.format(job.salary_max)}`;
}
