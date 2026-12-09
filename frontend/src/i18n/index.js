import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './resources.js';

export const languages = { en: 'English', te: 'తెలుగు', hi: 'हिन्दी' };
const storageKey = 'inclusivejobs.language.v1';

function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    return Object.hasOwn(languages, saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

function syncDocument(code) {
  document.documentElement.lang = code;
  document.documentElement.dir = i18next.dir(code);
}

i18next.on('languageChanged', syncDocument);
i18next.use(initReactI18next).init({
  resources, lng: initialLanguage(), supportedLngs: Object.keys(languages),
  fallbackLng: false, keySeparator: false, nsSeparator: false,
  interpolation: { escapeValue: false },
  parseMissingKeyHandler(key) {
    const code = i18next.language;
    if (code === 'en') return key;
    return `${code === 'te' ? 'ఆంగ్లంలో' : 'अंग्रेज़ी में'}: ${key}`;
  },
});

export function selectLanguage(code) {
  if (!Object.hasOwn(languages, code)) return;
  i18next.changeLanguage(code);
  try {
    localStorage.setItem(storageKey, code);
  } catch {
    // The active language can still be changed for this session.
  }
}

export default i18next;
