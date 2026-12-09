import { useEffect, useRef, useState } from 'react';
import { matchingVoice, recognitionConstructor } from '../services/voice.js';

const speechErrors = {
  'not-allowed':'Microphone permission was denied. You can type your command.',
  'service-not-allowed':'Microphone permission was denied. You can type your command.',
  'language-not-supported':'Speech is unavailable for this language. You can type your command.',
  'no-speech':'No speech was detected. You can type your command.',
};

export function useSpeechInput(locale, onTranscript) {
  const session = useRef(null);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const [heard, setHeard] = useState(false);
  const Recognition = recognitionConstructor();

  function cancel() {
    const current = session.current;
    session.current = null;
    if (current) {
      current.onresult = current.onend = current.onerror = null;
      current.abort?.();
    }
    setListening(false);
  }

  useEffect(() => {
    setHeard(false);
    setMessage('');
    return cancel;
  }, [locale]);

  function start() {
    if (!Recognition || session.current) return;
    try {
      const current = new Recognition();
      current.lang = locale;
      current.interimResults = false;
      current.continuous = false;
      current.onresult = event => {
        const value = event.results[event.resultIndex ?? 0]?.[0]?.transcript?.trim();
        if (value) {
          onTranscript(value);
          setHeard(true);
          setMessage('Review or edit the transcript before continuing.');
        }
      };
      current.onerror = event => {
        setMessage(speechErrors[event.error] ?? 'Voice input could not start. You can type your command.');
        setListening(false);
        if (session.current === current) session.current = null;
      };
      current.onend = () => {
        if (session.current === current) {
          session.current = null;
          setListening(false);
        }
      };
      session.current = current;
      setListening(true);
      setMessage('');
      current.start();
    } catch {
      session.current = null;
      setListening(false);
      setMessage('Voice input could not start. You can type your command.');
    }
  }
  return { available:Boolean(Recognition), listening, message, heard, start, stop:()=>session.current?.stop(), cancel };
}

export function useSpeechOutput(locale, rate) {
  const synthesis = globalThis.speechSynthesis;
  const [voice, setVoice] = useState(() => matchingVoice(locale));
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState(false);
  const active = useRef(null);
  function stop() {
    if (active.current) {
      active.current.onend = active.current.onerror = null;
      active.current = null;
      synthesis?.cancel();
    }
    setSpeaking(false);
  }
  useEffect(() => {
    const refresh = () => setVoice(matchingVoice(locale));
    refresh();
    synthesis?.addEventListener?.('voiceschanged', refresh);
    return () => { synthesis?.removeEventListener?.('voiceschanged', refresh); stop(); };
  }, [locale, synthesis]);

  function play(value, language = locale) {
    const selected = matchingVoice(language);
    stop();
    if (!synthesis || !selected || !globalThis.SpeechSynthesisUtterance) return false;
    try {
      const phrase = new SpeechSynthesisUtterance(value);
      phrase.voice = selected;
      phrase.lang = selected.lang;
      phrase.rate = rate;
      phrase.onend = () => { active.current = null; setSpeaking(false); };
      phrase.onerror = () => { active.current = null; setSpeaking(false); setError(true); };
      setError(false);
      setSpeaking(true);
      active.current = phrase;
      synthesis.speak(phrase);
      return true;
    } catch {
      active.current = null;
      setSpeaking(false);
      setError(true);
      return false;
    }
  }
  return { available:Boolean(synthesis && globalThis.SpeechSynthesisUtterance), voice, play, stop, speaking, error };
}
