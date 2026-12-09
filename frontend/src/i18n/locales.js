import { defaultLocale, languageStorageKey, localeRegistry, resolveLocale } from '../../../shared/locales.mjs';
export { defaultLocale, languageStorageKey, localeRegistry, resolveLocale };

export function readLocale(storage) {
  try { return resolveLocale(storage.getItem(languageStorageKey)) ?? defaultLocale; }
  catch { return defaultLocale; }
}

export function writeLocale(storage, code) {
  const locale = resolveLocale(code);
  if (!locale) return false;
  try { storage.setItem(languageStorageKey, locale); } catch { /* Session still works. */ }
  return true;
}

export function labelFallback(locale, key) {
  const prefix = localeRegistry[resolveLocale(locale)]?.missing;
  return prefix ? `${prefix}: ${key}` : key;
}
