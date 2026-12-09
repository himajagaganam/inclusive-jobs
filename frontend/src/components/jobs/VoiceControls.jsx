import { Mic, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchingVoice, recognitionConstructor, speechLocales } from '../../services/voice.js';

const recognitionErrors = {
  'not-allowed': 'Microphone permission was denied. You can type your search.',
  'service-not-allowed': 'Microphone permission was denied. You can type your search.',
  'language-not-supported': 'Speech recognition is unavailable for this language. You can type your search.',
  'no-speech': 'No speech was detected. You can type your search.',
};

export function VoiceSearch({ onTranscript }) {
  const { t, i18n } = useTranslation();
  const recognition = useRef(null);
  const [message, setMessage] = useState('');
  const [listening, setListening] = useState(false);
  const Recognition = recognitionConstructor();
  const locale = speechLocales[i18n.resolvedLanguage];

  useEffect(() => () => recognition.current?.abort(), [locale]);

  function start() {
    if (recognition.current) return;
    const session = new Recognition();
    session.lang = locale;
    session.interimResults = false;
    session.continuous = false;
    session.onresult = event => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onTranscript(transcript);
        setMessage('Review the transcript in the search field before searching.');
      }
    };
    session.onerror = event => {
      if (event.error !== 'aborted') setMessage(recognitionErrors[event.error] ?? 'Voice search could not start. You can type your search.');
    };
    session.onend = () => { recognition.current = null; setListening(false); };
    try {
      recognition.current = session;
      session.start();
      setListening(true);
      setMessage('Listening. Say a job title, skill, or category.');
    } catch {
      recognition.current = null;
      setMessage('Voice search could not start. You can type your search.');
    }
  }

  return (
    <div className="voice-controls">
      {Recognition && locale ? <>
        <button className="button button-outline" type="button" onClick={() => listening ? recognition.current?.stop() : start()}>
          <Mic size={17} aria-hidden="true" />{t(listening ? 'Stop listening' : 'Start voice search')}
        </button>
        <p>{t('Voice search uses your browser’s speech service. It starts only when you choose to use it.')}</p>
      </> : <p>{t('Voice search is unavailable in this browser. You can type your search.')}</p>}
      {message && <p role="status">{t(message)}</p>}
    </div>
  );
}

export function ReadJobAloud({ text, language }) {
  const { t } = useTranslation();
  const [available, setAvailable] = useState(() => Boolean(matchingVoice(language)));
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const synthesis = globalThis.speechSynthesis;

  useEffect(() => {
    const refresh = () => setAvailable(Boolean(matchingVoice(language)));
    refresh();
    synthesis?.addEventListener('voiceschanged', refresh);
    return () => {
      synthesis?.removeEventListener('voiceschanged', refresh);
      synthesis?.cancel();
    };
  }, [language, synthesis, text]);

  function play() {
    const voice = matchingVoice(language);
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => { setPlaying(false); setMessage('Audio playback was interrupted. The written description is available.'); };
    setMessage('');
    setPlaying(true);
    synthesis.speak(utterance);
  }

  return <div className="voice-controls">
    {available ? <button type="button" className="button button-outline" onClick={() => {
      if (playing) { synthesis.cancel(); setPlaying(false); } else play();
    }}>
      <Volume2 size={17} aria-hidden="true" />{t(playing ? 'Stop reading' : 'Read description aloud')}
    </button> : <p>{t('Read-aloud is unavailable for this language on this device. The written description is available.')}</p>}
    {message && <p role="status">{t(message)}</p>}
  </div>;
}
