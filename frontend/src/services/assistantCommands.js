import { localeRegistry, resolveLocale } from '../i18n/locales.js';

export const commands = {
  recommendations: ['show recommended jobs|find jobs matching my skills|show jobs matching my preferences|open my job recommendations',
    'సిఫార్సు చేసిన ఉద్యోగాలు చూపించండి|నా నైపుణ్యాలకు సరిపోయే ఉద్యోగాలు వెతకండి|నా ప్రాధాన్యాలకు సరిపోయే ఉద్యోగాలు చూపించండి|నా ఉద్యోగ సిఫార్సులు తెరవండి',
    'सुझाई गई नौकरियाँ दिखाएँ|मेरे कौशल से मेल खाने वाली नौकरियाँ खोजें|मेरी पसंद की नौकरियाँ दिखाएँ|मेरी नौकरी की सिफारिशें खोलें'],
  explain: ['explain why this job is recommended','ఈ ఉద్యోగాన్ని ఎందుకు సిఫార్సు చేశారో చెప్పండి','बताएँ यह नौकरी क्यों सुझाई गई'],
  home: ['go to homepage|home','ముఖపేజీకి వెళ్ళండి|ముఖపేజీ','मुखपृष्ठ पर जाएँ|मुखपृष्ठ'],
  dashboard: ['open my dashboard|dashboard','నా డాష్‌బోర్డ్ తెరవండి|డాష్‌బోర్డ్','मेरा डैशबोर्ड खोलें|डैशबोर्ड'],
  saved: ['open saved jobs|saved jobs','సేవ్ చేసిన ఉద్యోగాలు తెరవండి|సేవ్ చేసిన ఉద్యోగాలు','सहेजी हुई नौकरियाँ खोलें|सहेजी हुई नौकरियाँ'],
  applications: ['open my applications|my applications','నా దరఖాస్తులు తెరవండి|నా దరఖాస్తులు','मेरे आवेदन खोलें|मेरे आवेदन'],
  status: ['check my application status|application status','నా దరఖాస్తు స్థితి చూడండి|దరఖాస్తు స్థితి','मेरे आवेदन की स्थिति देखें|आवेदन की स्थिति'],
  notifications: ['open notifications|notifications','సూచనలు తెరవండి|సూచనలు','सूचनाएँ खोलें|सूचनाएँ'],
  apply: ['open application form|apply for this job','దరఖాస్తు ఫారం తెరవండి|ఈ ఉద్యోగానికి దరఖాస్తు తెరవండి','आवेदन फ़ॉर्म खोलें|इस नौकरी का आवेदन खोलें'],
  read: ['read the current job details|read job details','ఉద్యోగ వివరాలు చదవండి','नौकरी का विवरण पढ़ें'],
  stop: ['stop reading|stop speaking','చదవడం ఆపండి','पढ़ना रोकें'],
  repeat: ['repeat response','సమాధానం మళ్ళీ చెప్పండి','जवाब दोहराएँ'],
  help: ['show available commands|help','అందుబాటులో ఉన్న ఆదేశాలు చూపండి|సహాయం','उपलब्ध कमांड दिखाएँ|मदद'],
  guide: ['guide me to a job|guided job search','ఉద్యోగ శోధనలో మార్గనిర్దేశం చేయండి','नौकरी खोज में मार्गदर्शन करें'],
  larger: ['increase text size','అక్షర పరిమాణం పెంచండి','अक्षर का आकार बढ़ाएँ'],
  smaller: ['decrease text size','అక్షర పరిమాణం తగ్గించండి','अक्षर का आकार घटाएँ'],
  contrast: ['enable high contrast','అధిక కాంట్రాస్ట్ పెట్టండి','अधिक कंट्रास्ट चालू करें'],
  dark: ['enable dark mode','ముదురు థీమ్ పెట్టండి','गहरी थीम चालू करें'],
  easy: ['enable easy-read mode','సులభ పఠనం పెట్టండి','सरल भाषा चालू करें'],
  reset: ['reset accessibility settings','అందుబాటు సెట్టింగులు రీసెట్ చేయండి','सुगम्यता सेटिंग्स रीसेट करें'],
  languagePicker: ['change language','భాష మార్చండి','भाषा बदलें'],
};

const localeIndex = Object.fromEntries(Object.keys(localeRegistry).map((locale, index) => [locale, index]));
const normalized = value => value.normalize('NFKC').toLowerCase().replace(/[\u200c\u200d]/gu,'').replace(/[.!?।]+$/u,'').trim().replace(/\s+/gu,' ');
const languageWords = {
  english: 'en-IN', 'ఆంగ్లం': 'en-IN', 'अंग्रेज़ी': 'en-IN',
  telugu: 'te-IN', 'తెలుగు': 'te-IN', 'तेलुगु': 'te-IN',
  hindi: 'hi-IN', 'హిందీ': 'hi-IN', 'हिन्दी': 'hi-IN', 'हिंदी': 'hi-IN',
};
const categoryWords = [
  ['household', /housekeeping|domestic|గృహ|ఇంటి పని|घरेलू|सफ़ाई/u],
  ['arts', /music|arts|సంగీత|కళల|संगीत|कला/u],
  ['crafts', /tailoring|handicraft|టైలరింగ్|కుట్టు|सिलाई|हस्तशिल्प/u],
  ['hospitality', /hospitality|ఆతిథ్య|आतिथ्य|खानपान/u],
];
const cities = {
  'హైదరాబాద్':'Hyderabad', 'हैदराबाद':'Hyderabad',
  'బెంగళూరు':'Bengaluru', 'बेंगलुरु':'Bengaluru',
  'చెన్నై':'Chennai', 'चेन्नई':'Chennai',
  'కొచ్చి':'Kochi', 'कोच्चि':'Kochi',
  'పుణె':'Pune', 'पुणे':'Pune',
  'సూరత్':'Surat', 'सूरत':'Surat',
};
export const citySearch = value => cities[value.trim()] ?? value.trim();
const searchPrefixes = /^(?:find|search(?: for)?|show|చూపించండి|వెతకండి|శోధించండి|खोजें|दिखाएँ)\s+/u;
const searchSuffix = /\s+(?:చూపించండి|వెతకండి|శోధించండి|खोजें|दिखाएँ)$/u;
const locationPattern = /(?:\bin\s+([\p{L}\p{M}\s-]+)$|([\p{L}\p{M}\s-]+?)లో\s+ఉద్యోగాలు|([\p{L}\p{M}\s-]+?)\s+में\s+(?:काम|नौकरियाँ|नौकरियां|नौकरी))/u;

export function availableCommands(locale) {
  const i = localeIndex[resolveLocale(locale)] ?? 0;
  const search = [
    ['Find housekeeping jobs','గృహ సేవల ఉద్యోగాలు చూపించండి','घरेलू सेवाओं की नौकरियाँ दिखाएँ'],
    ['Search jobs in Hyderabad','హైదరాబాద్‌లో ఉద్యోగాలు చూపించండి','हैदराबाद में नौकरियाँ खोजें'],
    ['Find music jobs','సంగీత ఉద్యోగాలు చూపించండి','संगीत की नौकरियाँ दिखाएँ'],
    ['Find waiter jobs','వెయిటర్ ఉద్యోగాలు చూపించండి','वेटर की नौकरियाँ दिखाएँ'],
    ['Show work-from-home jobs','ఇంటి నుంచి చేసే ఉద్యోగాలు చూపించండి','घर से काम वाली नौकरियाँ दिखाएँ'],
    ['Show jobs requiring no formal education','చదువు అవసరం లేని ఉద్యోగాలు చూపించండి','बिना औपचारिक शिक्षा वाली नौकरियाँ दिखाएँ'],
    ['Show jobs with accessible entrances','అందుబాటు ప్రవేశం ఉన్న ఉద్యోగాలు చూపించండి','सुगम प्रवेश वाली नौकरियाँ दिखाएँ'],
    ['Show part-time jobs','పార్ట్ టైమ్ ఉద్యోగాలు చూపించండి','अंशकालिक नौकरियाँ दिखाएँ'],
    ['Show jobs with training','శిక్షణ ఇచ్చే ఉద్యోగాలు చూపించండి','प्रशिक्षण वाली नौकरियाँ दिखाएँ'],
  ];
  return [...search.map(row => row[i]), ...Object.values(commands).map(row => row[i].split('|')[0])];
}

export function recognizeCommand(input, locale) {
  if (typeof input !== 'string' || !input.trim() || input.length > 240) return { intent:'unknown' };
  const value = normalized(input);
  const i = localeIndex[resolveLocale(locale)] ?? 0;
  for (const [intent, labels] of Object.entries(commands)) {
    if (labels[i].split('|').map(normalized).includes(value)) return { intent };
  }
  const language = value.match(/^(?:change language to |switch to |భాషను మార్చండి\s+|भाषा बदलें\s+)(.+)$/u);
  if (language && Object.hasOwn(languageWords, language[1])) return { intent:'language', locale:languageWords[language[1]] };
  if (!searchPrefixes.test(value) && !searchSuffix.test(value) && !/^(jobs|ఉద్యోగాలు|नौकरियाँ|नौकरियां)$/u.test(value)) return { intent:'unknown' };
  const params = {};
  const item = value.replace(searchPrefixes,'').replace(searchSuffix,'');
  const location = item.match(locationPattern);
  if (location) params.location = citySearch((location[1] ?? location[2] ?? location[3]).replace(/\u200c$/u,''));
  const category = categoryWords.find(([,pattern]) => pattern.test(item));
  if (category) params.category = category[0];
  if (/part(?: |-)?time|పార్ట్ టైమ్|పాక్షిక|अंशकालिक/u.test(item)) params.type = 'part_time';
  if (/work(?: |-)?from(?: |-)?home|remote|ఇంటి నుంచి|రిమోట్|घर से|दूरस्थ/u.test(item)) params.mode = 'remote';
  if (/no formal education|చదువు అవసరం లేని|విద్య అవసరం లేని|बिना औपचारिक शिक्षा|औपचारिक शिक्षा की ज़रूरत नहीं/u.test(item)) params.education = 'none';
  if (/training|శిక్షణ|प्रशिक्षण/u.test(item)) params.training = 'yes';
  if (/accessible entrance|wheelchair access|వీల్చైర్ ప్రవేశం|అందుబాటు ప్రవేశం|व्हीलचेयर|सुगम प्रवेश/u.test(item)) params.feature = 'Wheelchair access';
  if (!Object.keys(params).length) {
    const query = item.replace(/\bjobs?\b|ఉద్యోగాలు|नौकरियाँ|नौकरियां|नौकरी/gu,' ').trim();
    if (/waiter|వెయిటర్|वेटर/u.test(query)) params.q = 'waiter';
    else if (query) params.q = query.slice(0,100);
  }
  return { intent:'search', params };
}

const dashboards = { seeker:'/seeker/dashboard', employer:'/employer/dashboard', ngo:'/ngo/dashboard', admin:'/admin/dashboard' };

export function commandPlan(command, { role, path }) {
  const dashboard = Object.hasOwn(dashboards, role) ? dashboards[role] : null;
  const job = path.match(/^\/jobs\/([1-9][0-9]{0,9})\/?$/u)?.[1];
  if (command.intent === 'search') return { path:'/jobs?' + new URLSearchParams(command.params) };
  if (command.intent === 'home') return { path:'/' };
  if (['dashboard','notifications'].includes(command.intent)) return dashboard ?
    { path:dashboard + (command.intent === 'notifications' ? '?view=notifications' : '') } : { error:'Sign in to use this command.' };
  if (command.intent === 'read') return job ? { job } : { error:'Open a job details page first.' };
  if (!['apply','status','saved','applications','recommendations','explain'].includes(command.intent)) return { error:'Command not recognised. Try an example below.' };
  if (!dashboard) return { error:'Sign in to use this command.' };
  if (role !== 'seeker') return { error:'This command needs a job seeker account.' };
  if (command.intent === 'apply') return job ? { path:`/jobs/${job}/apply` } : { error:'Open a job details page first.' };
  if (command.intent === 'recommendations') return { path:dashboard + '?view=recommendations' };
  if (command.intent === 'explain') return job ? { explanation:'/seeker/recommendations/' + job + '/explanation' }
    : { error:'Open a job details page first.' };
  if (command.intent === 'status') return { resource:'/seeker/applications' };
  return { path:dashboard + (command.intent === 'saved' ? '?view=saved' : '?view=applications') };
}
