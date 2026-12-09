import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './resources.js';
import { defaultLocale, labelFallback, localeRegistry, readLocale, resolveLocale, writeLocale } from './locales.js';

export const languages = Object.fromEntries(Object.entries(localeRegistry).map(([code, info]) => [code, info.label]));

i18next.on('languageChanged', code => {
  document.documentElement.lang = code;
  document.documentElement.dir = i18next.dir(code);
});
i18next.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(localeRegistry).map(([code, info]) => [code, resources[info.key]])),
  lng: readLocale(globalThis.localStorage), supportedLngs: Object.keys(localeRegistry), load: 'currentOnly',
  fallbackLng: false, keySeparator: false, nsSeparator: false,
  interpolation: { escapeValue: false },
  parseMissingKeyHandler: key => labelFallback(i18next.language ?? defaultLocale, key),
});

export function selectLanguage(code) {
  const locale = resolveLocale(code);
  if (!locale) return;
  writeLocale(globalThis.localStorage, locale);
  i18next.changeLanguage(locale);
}

export default i18next;
