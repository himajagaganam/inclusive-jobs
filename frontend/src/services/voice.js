export function recognitionConstructor(browser = globalThis) {
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function matchingVoice(language, browser = globalThis) {
  const voices = browser.speechSynthesis?.getVoices() ?? [];
  return voices.find(voice => voice.lang.toLowerCase() === language.toLowerCase())
    ?? voices.find(voice => voice.lang.split('-')[0] === language.split('-')[0]);
}

export const speechLocales = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };
