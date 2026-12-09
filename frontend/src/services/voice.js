import { localeRegistry } from '../i18n/locales.js';

export function recognitionConstructor(browser = globalThis) {
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function matchingVoice(language, browser = globalThis) {
  if (!language) return undefined;
  const voices = browser.speechSynthesis?.getVoices?.() ?? [];
  return voices.find(voice => voice.lang.toLowerCase() === language.toLowerCase())
    ?? voices.find(voice => voice.lang.toLowerCase().split('-')[0] === language.toLowerCase().split('-')[0]);
}

export const speechLocales = Object.fromEntries(Object.keys(localeRegistry).map(locale => [locale, locale]));
