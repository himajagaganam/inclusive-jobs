export const localeRegistry = {
  'en-IN': { key: 'en', label: 'English', missing: '' },
  'te-IN': { key: 'te', label: 'తెలుగు', missing: 'ఆంగ్లంలో' },
  'hi-IN': { key: 'hi', label: 'हिन्दी', missing: 'अंग्रेज़ी में' },
};

export const languageStorageKey = 'inclusivejobs.language.v1';
export const defaultLocale = 'en-IN';

export function resolveLocale(code) {
  if (typeof code !== 'string') return undefined;
  const normalized = code.toLowerCase();
  return Object.keys(localeRegistry).find(locale =>
    locale.toLowerCase() === normalized || localeRegistry[locale].key === normalized);
}
