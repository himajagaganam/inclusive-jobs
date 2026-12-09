import { useTranslation } from 'react-i18next';
import { useSpeechInput } from '../../hooks/useSpeech.js';

export default function VoiceInput({ onTranscript, language, microphoneLabel = 'Start microphone' }) {
  const { t, i18n } = useTranslation();
  const speech = useSpeechInput(language ?? i18n.resolvedLanguage, onTranscript);
  return <div className="voice-controls">
    {speech.available ? <button className="button button-outline" type="button"
      onClick={speech.listening ? speech.stop : speech.start}>
      {t(speech.listening ? 'Stop listening' : microphoneLabel)}
    </button> : <p>{t('Voice input is unavailable. You can still type.')}</p>}
    {speech.listening && <span role="status">{t('Listening…')}</span>}
    {speech.message && <p role="status">{t(speech.message)}</p>}
  </div>;
}
