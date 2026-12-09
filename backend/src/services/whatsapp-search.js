import { localeRegistry } from '../../../shared/locales.mjs';
import { whatsappText } from '../../../shared/whatsapp-messages.mjs';
import { citySearch } from '../../../shared/assistant-intents.mjs';
import { categories, educationLevels } from '../../../shared/marketplace.mjs';
import { listEligibleJobs, findEligibleJob } from './jobs.js';

const criteria = new Set(['title','skills','category','location','type','mode','training','education','experience','feature']);
const types = ['full_time','part_time','contract','internship','temporary','freelance','apprenticeship'];
const modes = ['on_site','hybrid','remote'];
const normalize = value => value.toLowerCase().normalize('NFKC').replace(/[\u200c\u200d]/gu,'').trim();
const digits = value => value.replace(/[०-९౦-౯]/gu, char => String(char.codePointAt(0) % 16 - 6));
export const localizedDigits = value => digits(value);

export function parseFilters(input) {
  if (!input.includes('=')) return null;
  const params = {};
  for (const part of input.split(';')) {
    const [name, raw, extra] = part.split('=');
    const key = name?.trim().toLowerCase();
    const value = raw?.trim();
    if (!criteria.has(key) || !value || extra !== undefined || value.length > 100 || Object.hasOwn(params,key)) return null;
    params[key] = key==='location' ? citySearch(value) : value;
  }
  if ((params.category && !Object.hasOwn(categories,params.category))
      || (params.type && !types.includes(params.type))
      || (params.mode && !modes.includes(params.mode))
      || (params.training && !['yes','no'].includes(params.training))
      || (params.education && !Object.hasOwn(educationLevels,params.education))
      || (params.experience && !/^\d{1,2}$/.test(digits(params.experience)))) return null;
  return params;
}

const titleTerms = [
  /housekeeping|domestic|cleaning|గృహ|శుభ్రపరచడం|घरेलू|सफ़ाई/u,
  /music|singing|సంగీత|पढ़ाना|संगीत/u,
  /hospitality|cooking|ఆతిథ్య|వంట|आतिथ्य|खाना बनाना/u,
  /tailoring|stitching|కుట్టు|सिलाई/u,
  /retail|sales|చిల్లర|खुदरा/u,
];
const categoryKeys = ['household','arts','hospitality','crafts','retail'];
const contains = (source, value) => normalize(String(source ?? '')).includes(normalize(value));

const sameFacility = (name, search) => normalize(name)===normalize(search)
  || Object.keys(localeRegistry).some(locale => normalize(whatsappText(locale,name))===normalize(search));

export function filterJobs(jobs, params) {
  const keywords = params.q?.split(/\s+/u).filter(Boolean) ?? [];
  const inferred = params.q && categoryKeys[titleTerms.findIndex(pattern => pattern.test(normalize(params.q)))];
  return jobs.filter(job => {
    const skills = (job.required_skills ?? []).join(' ');
    const search = [job.title, skills, job.responsibilities, categories[job.category]].join(' ');
    return (!params.title || contains(job.title, params.title))
      && (!params.skills || contains(skills, params.skills))
      && (!params.category || job.category === params.category)
      && (!params.location || contains(job.location, params.location))
      && (!params.type || job.employment_type === params.type)
      && (!params.mode || job.work_mode === params.mode)
      && (!params.training || job.training_available === (params.training === 'yes'))
      && (!params.education || job.education_level === params.education)
      && (!params.experience || job.min_years_experience === Number(digits(params.experience)))
      && (!params.feature || job.accessibility_features?.some(item => item.status==='confirmed' && sameFacility(item.name,params.feature)))
      && (inferred === job.category || keywords.every(term=>contains(search,term)));
  }).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at) || b.id-a.id);
}

export function createMessagingJobs(run) {
  return {
    async search(params, offset, limit) {
      const matches = filterJobs(await listEligibleJobs(run), params);
      return { jobs:matches.slice(offset,offset+limit), more:matches.length>offset+limit };
    },
    detail: id => findEligibleJob(id,run),
  };
}
