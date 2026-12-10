import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { defaultLocale, labelFallback, localeRegistry, readLocale, resolveLocale, writeLocale } from './locales.js';

export const languages = Object.fromEntries(Object.entries(localeRegistry).map(([code, info]) => [code, info.label]));
const dictionaries = {
  'en-IN': () => import('virtual:inclusivejobs-locale-en'),
  'te-IN': () => import('virtual:inclusivejobs-locale-te'),
  'hi-IN': () => import('virtual:inclusivejobs-locale-hi'),
};
const pending = new Map();

i18next.on('languageChanged', code => {
  document.documentElement.lang = code;
  document.documentElement.dir = i18next.dir(code);
});

function load(locale) {
  if (!pending.has(locale)) pending.set(locale, dictionaries[locale]().then(module => module.default).catch(error => {
    pending.delete(locale);
    throw error;
  }));
  return pending.get(locale);
}

export async function loadDocumentDictionary(locale) {
  return (await load(locale)).translation;
}

async function start() {
  let locale = readLocale(globalThis.localStorage);
  let dictionary;
  try {
    dictionary = await load(locale);
  } catch (error) {
    if (locale === defaultLocale) throw error;
    locale = defaultLocale;
    dictionary = await load(locale);
  }
  await i18next.use(initReactI18next).init({
    resources: { [locale]:dictionary },
    lng: locale, supportedLngs: Object.keys(localeRegistry), load: 'currentOnly',
    fallbackLng: false, keySeparator: false, nsSeparator: false,
    interpolation: { escapeValue: false },
    parseMissingKeyHandler: key => labelFallback(i18next.language ?? defaultLocale, key),
  });
}

export const localeReady = start();
let languageRequest = 0;

export async function selectLanguage(code) {
  const locale = resolveLocale(code);
  if (!locale) return false;
  const request = ++languageRequest;
  try {
    const dictionary = await load(locale);
    if (request !== languageRequest) return true;
    i18next.addResourceBundle(locale, 'translation', dictionary.translation);
    await i18next.changeLanguage(locale);
    if (request === languageRequest) writeLocale(globalThis.localStorage, locale);
    return true;
  } catch {
    return false;
  }
}

export default i18next;
