import { useTranslation } from 'react-i18next';
import { Field } from './DashboardControls.jsx';
import VoiceInput from '../assistant/VoiceInput.jsx';

export function ResumeField({ label, value='', update, limit=1200, multiline=false, type='text', dictation, language }) {
  return <Field label={label}>{id=><>
    {multiline ? <textarea id={id} rows={4} maxLength={limit} value={value} onChange={e=>update(e.target.value)} />
      : <input id={id} type={type} maxLength={limit} value={value} onChange={e=>update(e.target.value)} />}
    {dictation && <VoiceInput language={language} onTranscript={speech=>update([value,speech].filter(Boolean).join(' ').slice(0,limit))} />}
  </>}</Field>;
}

export function ResumeEntries({ values, update, fields, heading, language }) {
  const { t }=useTranslation();
  return <div className="stage5-form">
    {values.map((entry,index)=><fieldset key={index}>
      <legend>{t('Entry {{number}}',{number:index+1})}</legend>
      {Object.entries(fields).map(([key,[label,limit]])=><ResumeField key={key} label={label} limit={limit}
        language={language} multiline={limit>=1000} dictation={key==='responsibilities'} value={entry[key]}
        update={value=>update(values.map((item,position)=>position===index ? {...item,[key]:value} : item))} />)}
      <button type="button" className="button button-outline" onClick={()=>update(values.filter((_,position)=>position!==index))}>{t('Remove entry')}</button>
    </fieldset>)}
    {values.length<12 && <button type="button" className="button button-outline" onClick={()=>update([...values,{}])}>{t(heading)}</button>}
  </div>;
}
