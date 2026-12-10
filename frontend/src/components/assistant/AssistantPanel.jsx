import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { nextTextSize } from '../../context/accessibilityPreferences.js';
import { languages, selectLanguage } from '../../i18n/index.js';
import { applicationStatuses } from '../../../../shared/recruitment.mjs';
import { availableCommands, commandPlan, recognizeCommand } from '../../services/assistantCommands.js';
import { dashboardRequest } from '../../services/dashboard.js';
import { jobsApi } from '../../services/jobs.js';
import { useSpeechOutput } from '../../hooks/useSpeech.js';
import { factorLabels } from '../dashboard/RecommendationFactors.jsx';
import { Field } from '../dashboard/DashboardControls.jsx';
import GuidedSearch from './GuidedSearch.jsx';
import VoiceInput from './VoiceInput.jsx';
import { matchingVoice, recognitionConstructor } from '../../services/voice.js';

export default function AssistantPanel({ close }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { preferences, setPreference, reset } = useAccessibility();
  const route = useLocation();
  const navigate = useNavigate();
  const [input,setInput] = useState('');
  const [reply,setReply] = useState(null);
  const [guide,setGuide] = useState(false);
  const [help,setHelp] = useState(false);
  const [rate,setRate] = useState(1);
  const [busy,setBusy] = useState(false);
  const [spoken,setSpoken] = useState(false);
  const [heard,setHeard] = useState(false);
  const language = i18n.resolvedLanguage;
  const speech = useSpeechOutput(language, rate);
  const inputRef = useRef(null);

  function go(params) {
    const query = new URLSearchParams(params);
    close();
    navigate('/jobs?' + query);
  }
  function respond(key, values) {
    const text = t(key, values);
    setReply({ text, language });
    if (spoken) speech.play(text);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const command = recognizeCommand(input, language);
    const intent = command.intent;
    if (intent === 'unknown') return respond('Command not recognised. Try an example below.');
    if (intent === 'help') { setHelp(true); return respond('Choose an example or type a command.'); }
    if (intent === 'guide') { setGuide(true); return; }
    if (intent === 'stop') { speech.stop(); return; }
    if (intent === 'repeat') { if (reply) speech.play(reply.text,reply.language); return; }
    if (intent === 'languagePicker') {
      document.getElementById('assistant-language')?.focus();
      return;
    }
    if (intent === 'language') { selectLanguage(command.locale); return; }
    if (intent === 'reset') { reset(); return respond('Accessibility preferences reset.'); }
    if (intent === 'larger' || intent === 'smaller') {
      const size = nextTextSize(preferences.textSize, intent === 'larger' ? 1 : -1);
      setPreference('textSize',size);
      return respond('Text size is now {{size}}%.',{size});
    }
    if (['contrast','dark','easy'].includes(intent)) {
      if (intent === 'easy') setPreference('easyRead',true);
      else setPreference('theme',intent);
      return respond('Accessibility preference updated.');
    }

    const plan = commandPlan(command,{role:user?.role,path:route.pathname});
    if (plan.error) return respond(plan.error);
    if (plan.resumeStep) {
      close();
      window.dispatchEvent(new CustomEvent('resume-step',{detail:plan.resumeStep}));
      return;
    }
    if (plan.path) { close(); navigate(plan.path); return; }
    setBusy(true);
    try {
      if (plan.job) {
        const job = await jobsApi.detail(plan.job);
        const text = `${job.title}. ${job.description}`;
        const source = job.content_language ?? 'en';
        setReply({text,language:source});
        if (spoken) speech.play(text,source);
      }
      if (plan.explanation) {
        const { score, factors } = await dashboardRequest(plan.explanation);
        const matched = factors.filter(factor => ['match', 'partial'].includes(factor.state))
          .map(factor => t(factorLabels[factor.key])).join(', ');
        if (score === null) respond('This job has no compatibility score yet.');
        else {
          const formatted = new Intl.NumberFormat(language, {style:'percent'}).format(score/100);
          respond(matched ? 'Compatibility: {{score}}. Matching factors: {{factors}}.' : 'Compatibility: {{score}}',
            {score:formatted, factors:matched});
        }
      }
      if (plan.resource) {
        const { applications } = await dashboardRequest(plan.resource);
        if (!applications.length) respond('You have no applications yet.');
        else respond('Most recent application: {{status}}.',{status:t(applicationStatuses[applications[0].status])});
      }
    } catch {
      respond('Could not load that information. Try again or open the relevant page.');
    } finally { setBusy(false); }
  }

  return <div className="stage5-form">
    <p>{t('Use the typed assistant at any time. Microphone recognition may use your browser provider and require internet access.')}</p>
    <p>{t('The assistant opens forms for you. Submitting, sharing, publishing and accepting still need your confirmation on the form.')}</p>
    <div className="stage5-grid">
      <label className="field" htmlFor="assistant-language">{t('Language')}
        <select id="assistant-language" value={language} onChange={event=>{setReply(null);selectLanguage(event.target.value);}}>
          {Object.entries(languages).map(([locale,label])=><option key={locale} value={locale} lang={locale}>{label}</option>)}
        </select>
      </label>
      <Field label="Speaking rate">{id=><select id={id} value={rate} onChange={event=>setRate(Number(event.target.value))}>
        <option value="0.7">{t('Slow')}</option><option value="1">{t('Default')}</option><option value="1.2">{t('Fast')}</option>
      </select>}</Field>
    </div>
    <dl className="detail-facts">
      <div><dt>{t('Interface language')}</dt><dd>{languages[language]}</dd></div>
      <div><dt>{t('Recognition API')}</dt><dd>{t(recognitionConstructor()?'Available':'Unavailable')}</dd></div>
      <div><dt>{t('Speech synthesis')}</dt><dd>{t(speech.available?'Available':'Unavailable')}</dd></div>
      <div><dt>{t('Matching voice')}</dt><dd>{t(speech.voice?'Available':'Unavailable')}</dd></div>
      <div><dt>{t('Microphone check')}</dt><dd>{t(heard?'Transcript received':'Not verified in this session')}</dd></div>
    </dl>
    {!guide && <>
      <form className="stage5-form" onSubmit={submit} aria-busy={busy}>
        <Field label="Type or edit a command">{id=><input id={id} ref={inputRef} value={input} maxLength={240}
          onChange={event=>setInput(event.target.value)} required />}</Field>
        <div className="button-row">
          <button className="button button-primary" type="submit" disabled={busy}>{t(busy?'Loading…':'Run command')}</button>
          <button className="button button-outline" type="button" onClick={()=>setGuide(true)}>{t('Guided job search')}</button>
        </div>
      </form>
      <VoiceInput onTranscript={value=>{setInput(value.slice(0,240));setHeard(true);inputRef.current?.focus();}} />
    </>}
    {guide && <><GuidedSearch onSearch={go} /><button type="button" className="button button-outline" onClick={()=>setGuide(false)}>{t('Back to commands')}</button></>}
    <label className="check-field"><input type="checkbox" checked={spoken} disabled={!speech.voice}
      onChange={event=>setSpoken(event.target.checked)} />{t('Read assistant responses aloud')}</label>
    {reply && <p role="status" lang={reply.language} dir="auto">{reply.text}</p>}
    {speech.error && <p role="status">{t('Audio playback was interrupted. The written description is available.')}</p>}
    {reply && !matchingVoice(reply.language) && <p>{t('No matching voice is installed. Read the response above.')}</p>}
    <div className="button-row">
      {reply && <button className="button button-outline" type="button" disabled={!matchingVoice(reply.language)}
        onClick={()=>speech.play(reply.text,reply.language)}>{t('Repeat response')}</button>}
      {speech.speaking && <button className="button button-outline" type="button" onClick={speech.stop}>{t('Stop reading')}</button>}
      <button className="button button-outline" type="button" aria-expanded={help} onClick={()=>setHelp(!help)}>{t('Show available commands')}</button>
    </div>
    {(help || reply?.text===t('Command not recognised. Try an example below.')) && <ul className="assistant-examples">
      {availableCommands(language).map(example=><li key={example}><button type="button" className="button button-outline"
        onClick={()=>{setGuide(false);setInput(example);requestAnimationFrame(()=>inputRef.current?.focus());}}>{example}</button></li>)}
    </ul>}
    <Link className="card-link" to="/accessibility" onClick={close}>{t('Accessibility help')}</Link>
  </div>;
}
