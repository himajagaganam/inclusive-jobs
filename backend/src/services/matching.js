export const weights = {
  skills: 30, interests: 20, location: 15, employment: 10,
  education: 10, experience: 5, accessibility: 10,
};

const synonyms = [
  ['music','singing','music teaching','సంగీతం','పాడటం','संगीत','गायन'],
  ['housekeeping','cleaning','domestic services','ఇంటి పని','శుభ్రపరచడం','सफ़ाई','घरेलू काम'],
  ['cooking','kitchen assistance','వంట','खाना बनाना','रसोई सहायता'],
  ['tailoring','stitching','sewing','కుట్టు','సిలाई'],
  ['retail','customer service','చిల్లర విక్రయం','खुदरा','ग्राहक सेवा'],
  ['driving','delivery','డ్రైవింగ్','वाहन चलाना','डिलीवरी'],
  ['programming','software development','ప్రోగ్రామింగ్','प्रोग्रामिंग','सॉफ्टवेयर विकास'],
  ['hospitality','ఆతిథ్యం','आतिथ्य'],
  ['wheelchair access','వీల్‌చైర్ ప్రవేశం','व्हीलचेयर से पहुँच'],
  ['accessible restrooms','అందుబాటులో ఉండే మరుగుదొడ్లు','सुगम शौचालय'],
  ['assistive technology','సహాయక సాంకేతికత','सहायक तकनीक'],
  ['quiet workspace','నిశ్శబ్ద పని ప్రదేశం','शांत कार्यस्थल'],
  ['hyderabad','హైదరాబాద్','हैदराबाद'],
  ['part time','పార్ట్ టైమ్','अंशकालिक'], ['full time','పూర్తి సమయం','पूर्णकालिक'],
  ['freelance','ఫ్రీలాన్స్','फ्रीलांस'], ['contract','ఒప్పందం','अनुबंध'],
];
const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
  .replace(/[\u200c\u200d]/gu, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const phrase = (source, term) => Boolean(term) && (' ' + source + ' ').includes(' ' + term + ' ');
const canonical = value => {
  const normalized = normalize(value);
  return synonyms.find(group => group.some(item => normalize(item) === normalized))?.[0] ?? normalized;
};
const education = { none:0, school:1, vocational:2, higher:2 };
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;

function overlaps(value, sources) {
  const term = normalize(value);
  const variants = synonyms.find(group => group.some(item => normalize(item) === term)) ?? [term];
  return variants.some(item => sources.some(source => phrase(normalize(source), normalize(item))));
}

export function scoreJob(profile, job) {
  const factors = [];
  function add(key, value, state = value == null ? 'unknown' : value === 1 ? 'match' : value > 0 ? 'partial' : 'conflict') {
    factors.push({ key, weight: weights[key], value, state });
  }
  const sources = [...(job.required_skills ?? []), ...(job.preferred_skills ?? []), job.responsibilities, job.qualifications, job.title];
  const skills = [...new Set([...(profile.skills ?? []), ...(profile.vocational_skills ?? []), ...(profile.artistic_talents ?? [])].map(normalize))].filter(Boolean);
  if (skills.length) add('skills', mean(skills.map(skill => Number(overlaps(skill, sources)))));
  const categories = profile.preferred_categories ?? [];
  const interests = (profile.interests ?? '').split(/[,;\n]/u).map(normalize).filter(Boolean);
  const interestsScore = [];
  if (categories.length) interestsScore.push(Number(categories.includes(job.category)));
  if (interests.length) interestsScore.push(mean(interests.map(item => Number(overlaps(item, sources)))));
  if (interestsScore.length) add('interests', mean(interestsScore));
  const locations = profile.preferred_locations ?? [];
  if (locations.length) add('location', Number(locations.some(location => overlaps(location, [job.location]))));
  const employment = [];
  const types = (profile.employment_preferences ?? '').split(/[,;\n]/u).map(normalize).filter(Boolean);
  if (types.length) employment.push(Number(types.some(type => overlaps(type, [job.employment_type]))));
  if (profile.preferred_work_mode) employment.push(Number(normalize(profile.preferred_work_mode) === normalize(job.work_mode)));
  if (profile.work_schedule && job.work_schedule) employment.push(Number(overlaps(profile.work_schedule, [job.work_schedule])));
  if (employment.length || profile.work_schedule) add('employment', employment.length ? mean(employment) : null);
  if (Object.hasOwn(education, profile.education_level)) add('education',
    Object.hasOwn(education, job.education_level) ? Number(education[profile.education_level] >= education[job.education_level]) : null);
  if (Number.isInteger(profile.experience_years)) add('experience',
    Number.isInteger(job.min_years_experience) ? Number(profile.experience_years >= job.min_years_experience) : null);

  const requested = new Map((profile.matching_facilities ?? []).map(name => [canonical(name), name]));
  requested.delete('');
  const facilities = new Map(job.accessibility_features?.map(feature => [canonical(feature.name), feature]));
  const facilityMatches = [...requested].map(([key, name]) => {
    const feature = facilities.get(key);
    return { name:feature?.name ?? name, status:feature?.status ?? 'unknown' };
  });
  if (requested.size) {
    const known = facilityMatches.filter(feature => feature.status !== 'unknown');
    add('accessibility', known.length ? mean(known.map(feature => Number(feature.status === 'confirmed'))) : null);
  }
  const applicable = factors.filter(factor => factor.value != null);
  const denominator = applicable.reduce((sum, factor) => sum + factor.weight, 0);
  const score = denominator ? Math.round(100 * applicable.reduce((sum, factor) => sum + factor.weight * factor.value, 0) / denominator) : null;
  return { score, factors, facilityMatches };
}

export function rankJobs(profile, jobs) {
  return jobs.map(job => ({ job, ...scoreJob(profile, job) })).sort((a, b) =>
    (b.score ?? -1) - (a.score ?? -1)
    || Date.parse(b.job.published_at) - Date.parse(a.job.published_at) || b.job.id - a.job.id);
}
