import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { categories, educationLevels } from '../../../../shared/marketplace.mjs';
import { citySearch } from '../../services/assistantCommands.js';
import { Field } from '../dashboard/DashboardControls.jsx';
import VoiceInput from './VoiceInput.jsx';

const questions = [
  ['category', 'Preferred job categories', categories],
  ['location', 'Location'],
  ['q', 'Skills and interests'],
  ['type', 'Employment type', { full_time:'Full-time', part_time:'Part-time', freelance:'Freelance', contract:'Contract' }],
  ['experience', 'Experience', { 0:'No prior experience required', 1:'One year', 2:'Two years' }],
  ['education', 'Education', educationLevels],
  ['feature', 'Accessibility feature', { 'Wheelchair access':'Wheelchair access', 'Remote work':'Remote work', 'Accessible restrooms':'Accessible restrooms' }],
];

export default function GuidedSearch({ onSearch }) {
  const { t } = useTranslation();
  const [step,setStep] = useState(0);
  const [answers,setAnswers] = useState({});
  const [speechHint,setSpeechHint] = useState('');
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  const review = step === questions.length;
  const [key,label,choices] = questions[step] ?? [];
  const value = answers[key] ?? '';
  function set(value) { setAnswers(current => ({ ...current,[key]:value })); }
  function advance() { setSpeechHint(''); setStep(step+1); }
  function submit(event) {
    event.preventDefault();
    if (!review) return advance();
    const params = Object.fromEntries(Object.entries(answers).filter(([,item])=>item.trim()));
    if (params.location) params.location = citySearch(params.location);
    onSearch(params);
  }
  return <form className="stage5-form" onSubmit={submit}>
    <h3 ref={heading} tabIndex={-1}>{t(review ? 'Review search preferences' : 'Guided job search')}</h3>
    {review ? <dl className="detail-facts">{questions.map(([question,title,options]) => <div key={question}>
      <dt>{t(title)}</dt><dd>{answers[question] ? options ? t(options[answers[question]]) : answers[question] : t('Not specified')}</dd>
    </div>)}</dl> : <>
      <p role="status">{t('Step {{step}} of {{total}}',{step:step+1,total:questions.length})}</p>
      <Field label={label}>{id => choices ?
        <select id={id} value={value} onChange={event=>set(event.target.value)}>
          <option value="">{t('All options')}</option>
          {Object.entries(choices).map(([value,name])=><option key={value} value={value}>{t(name)}</option>)}
        </select> : <input id={id} value={value} maxLength={100} onChange={event=>set(event.target.value)} />}</Field>
      <VoiceInput key={key} onTranscript={value=>{
        if (!choices) { set(value.slice(0,100)); return; }
        const match = Object.entries(choices).find(([id,label])=>[id,label,t(label)].some(candidate=>candidate.toLowerCase()===value.toLowerCase()));
        if (match) { set(match[0]); setSpeechHint(''); }
        else setSpeechHint('Choose a listed option or skip this step.');
      }} />
      {speechHint && <p role="status">{t(speechHint)}</p>}
    </>}
    <div className="button-row">
      {!!step && <button className="button button-outline" type="button" onClick={()=>{setSpeechHint('');setStep(step-1);}}>{t('Previous step')}</button>}
      {!review && <button className="button button-outline" type="button" onClick={()=>{set('');advance();}}>{t('Skip this step')}</button>}
      <button className="button button-primary" type="submit">{t(review?'Search jobs':'Next step')}</button>
    </div>
  </form>;
}
