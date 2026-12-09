import { recognizeCommand } from '../../../shared/assistant-intents.mjs';
import { defaultLocale, localeRegistry, resolveLocale } from '../../../shared/locales.mjs';
import { whatsappText } from '../../../shared/whatsapp-messages.mjs';
import { educationLevels, payPeriods } from '../../../shared/marketplace.mjs';
import { localizedDigits, parseFilters } from './whatsapp-search.js';

const menu = ['Find jobs','Check application status','Get employment assistance','Open InclusiveJobs website','Change language','Help'];
const types = { full_time:'Full-time', part_time:'Part-time', contract:'Contract', internship:'Internship',
  temporary:'Temporary', freelance:'Freelance', apprenticeship:'Apprenticeship' };
const aliases = {
  reset: /^(reset|రీసెట్|रीसेट)$/iu,
  menu: /^(0|menu|మెనూ|मेनू)$/iu,
  next: /^(next|తదుపరి|अगला)$/iu,
};
const localeOptions = Object.keys(localeRegistry);
const pageSize = 3;
const resetSearch = { params:null, offset:0, ids:[], more:false };
const newState = { locale:null, step:'language', ...resetSearch };
const paths = { home:'/', applications:'/seeker/dashboard?view=applications', ngo:'/ngos', assistance:'/seeker/dashboard?view=assistance' };
const knownCities = /^(hyderabad|bengaluru|bangalore|chennai|kochi|pune|surat|mumbai|delhi|kolkata|remote|హైదరాబాద్|हैदराबाद)$/iu;

const clipped = (value, length = 120) => String(value ?? '').replace(/[\r\n]+/gu,' ').slice(0,length);

export function createConversation(jobs, base) {
  const link = (label,path) => ({ label, href:base ? new URL(path,base).href : path });
  return async function converse(previous, input, { unsupported = false } = {}) {
    let state = previous ?? newState;
    const raw = typeof input==='string' ? input.trim() : '';
    const value = localizedDigits(raw);
    const locale = () => state.locale ?? defaultLocale;
    const t = key => whatsappText(locale(),key);
    const reply = (lines, links = []) => ({ state, response:{ locale:locale(), lines, links } });
    const languages = () => reply([t('Welcome to InclusiveJobs — Talent Beyond Barriers.'), t('Choose your preferred language.'),
      ...localeOptions.map((code,index)=>(index+1)+'. '+localeRegistry[code].label)]);
    const choices = () => reply([...menu.map((key,index)=>(index+1)+'. '+t(key)),t('Reply with a number or type a command. Type 0 for the menu.')]);
    const instructions = () => reply([t('Enter a job title, skill, or search command.'),
      t('You can combine filters with semicolons. Example: location=Hyderabad; type=part_time; experience=0.'),
      t('Filter keys: title, skills, category, location, type, mode, training, education, experience, feature.'),
      t('Type 0 for the menu or reset to restart.')]);
    const number = /^\d$/u.test(value) ? Number(value) : null;
    const command = recognizeCommand(raw,locale());
    const chosenLanguage = /^\d$/u.test(value) ? localeOptions[number-1] : resolveLocale(value)
      ?? localeOptions.find(code => localeRegistry[code].label.toLowerCase()===value.toLowerCase());
    if (unsupported || raw.length > 240) return reply([t('Send a short text message, up to 240 characters.')]);
    if (aliases.reset.test(value)) { state = newState; return languages(); }
    if (state.step==='language' || !state.locale) {
      if (!chosenLanguage) return languages();
      state = { ...newState, locale:chosenLanguage, step:'menu' };
      return choices();
    }
    if (aliases.menu.test(value)) { state = {...state,...resetSearch,step:'menu'}; return choices(); }
    if (command.intent==='language') { state = {...state,...resetSearch,locale:command.locale,step:'menu'}; return choices(); }
    if (command.intent==='languagePicker' || (state.step==='menu' && number===5)) {
      state = {...state,...resetSearch,step:'language'};
      return languages();
    }
    if (['status','applications'].includes(command.intent) || (state.step==='menu' && number===2))
      return reply([t('Sign in to view your applications privately.')],[link(t('My applications'),paths.applications)]);
    if (/^(employment assistance|ఉద్యోగ సహాయం|रोजगार सहायता)$/iu.test(value) || (state.step==='menu' && number===3))
      return reply([t('Explore verified NGO assistance on InclusiveJobs. You control whether to share your profile.')],
        [link(t('NGO information'),paths.ngo),link(t('NGO assistance'),paths.assistance)]);
    if (command.intent==='home' || (state.step==='menu' && number===4))
      return reply([], [link(t('Open InclusiveJobs website'),paths.home)]);
    if (command.intent==='help' || (state.step==='menu' && number===6)) return instructions();
    if (state.step==='menu' && number===1) { state = {...state,...resetSearch,step:'search'}; return instructions(); }
    if (state.step==='results' && number>=1 && number<=state.ids.length) {
      const job = await jobs.detail(state.ids[number-1]);
      if (!job) return reply([t('That listing is no longer available. Search again.')]);
      const nf = new Intl.NumberFormat(locale());
      const formatSalary = job.salary_currency && job.salary_min != null && job.salary_max != null
        ? new Intl.NumberFormat(locale(),{ style:'currency',currency:job.salary_currency }) : null;
      const location = ['individual','household'].includes(job.organization.provider_type)
        && !knownCities.test(job.location) ? t('Unknown') : clipped(job.location,80);
      const levels = group => (job.accessibility_features ?? []).filter(item=>item.status===group)
        .slice(0,8).map(item=>clipped(t(item.name),64)).join(', ');
      const lines = [
        clipped(job.title),
        t('Provider')+': '+clipped(job.organization.name),
        t('Location')+': '+location,
        t('Employment type')+': '+t(types[job.employment_type] ?? 'Unknown'),
        t('Vacancies')+': '+nf.format(job.vacancies),
        t('Education')+': '+t(job.education_level==='unspecified' ? 'Unknown' : educationLevels[job.education_level] ?? 'Unknown'),
        t('Minimum years of experience')+': '+nf.format(job.min_years_experience),
        t('Training')+': '+t(job.training_available==null ? 'Unknown' : job.training_available ? 'Available' : 'Unavailable'),
        t('Facilities confirmed')+': '+(levels('confirmed') || t('Unknown')),
        t('Facilities with unknown status')+': '+(levels('unknown') || t('Unknown')),
      ];
      if (levels('unavailable')) lines.push(t('Facilities reported unavailable')+': '+levels('unavailable'));
      if (formatSalary) lines.push(t('Salary')+': '+formatSalary.format(job.salary_min)+' – '+formatSalary.format(job.salary_max)
        +(payPeriods[job.salary_frequency] ? ' '+t(payPeriods[job.salary_frequency]) : ''));
      if (job.application_deadline) lines.push(t('Application deadline')+': '+new Intl.DateTimeFormat(locale(),{
        dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata',
      }).format(new Date(job.application_deadline))+' (IST)');
      return reply([...lines,t('Sign in and review your application on the website before submitting.')],
        [link(t('Job details'),'/jobs/'+job.id),link(t('Apply on InclusiveJobs'),'/jobs/'+job.id+'/apply')]);
    }

    const next = state.step==='results' && state.more && aliases.next.test(value);
    const structured = parseFilters(raw);
    const search = next ? state.params : structured ?? (command.intent==='search' ? command.params :
      state.step==='search' && raw && !raw.includes('=') && number===null ? {q:clipped(raw,100)} : null);
    if (!search) return reply([t('That command was not recognised.'),t('Type 0 for the menu or reset to restart.')]);
    const offset = next ? state.offset+pageSize : 0;
    const result = await jobs.search(search,offset,pageSize);
    state = {...state,step:'results',params:result.more ? search : null,offset,ids:result.jobs.map(job=>job.id),more:result.more && offset<297};
    if (!result.jobs.length) return reply([t('No eligible jobs match that search.'),t('Type 0 for the menu or reset to restart.')]);
    return reply([t('Available jobs'),...result.jobs.map((job,index)=>(index+1)+'. '+clipped(job.title)+' · '+clipped(job.organization.name)),
      t('Reply with a result number for details. Type 0 for the menu.'),...(state.more ? [t('Type next for more results.')] : [])]);
  };
}
