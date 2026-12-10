import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadDocumentDictionary } from '../../i18n/index.js';
import { resumeSkills, resumeExtras } from '../../../../shared/resumes.mjs';

const present = object => Object.values(object ?? {}).some(value=>String(value).trim());

export default function ResumeDocument({ draft, onReady }) {
  const { t } = useTranslation();
  const [result,setResult] = useState(null);
  const language = draft.language;
  useEffect(()=>{
    let cancelled=false;
    loadDocumentDictionary(language).then(dictionary=>{
      if (!cancelled) setResult({language,dictionary});
    }).catch(()=>{
      if (!cancelled) setResult({language,error:true});
    });
    return ()=>{cancelled=true;};
  },[language]);
  const ready = result?.language===language && Boolean(result.dictionary);
  useEffect(()=>{ onReady(ready); return ()=>onReady(false); },[ready,onReady]);
  if (!ready) return <p role={result?.error ? 'alert':'status'}>
    {t(result?.error ? 'Could not load that language. Try again.' : 'Loading…')}
  </p>;
  const label=key=>result.dictionary[key] ?? key;
  const {personal,summary,skills,experience,education,extra}=draft.content;
  const contact=[personal.email,personal.phone,[personal.city,personal.state].filter(Boolean).join(', '),personal.link].filter(Boolean);
  const rows=(values, category)=>values.filter(present).map((item,index)=>{
    const isWork=category==='work';
    return <div className="resume-entry" key={index}>
      {(isWork ? item.role : item.program) && <h4 dir="auto">{isWork ? item.role : item.program}</h4>}
      <p dir="auto">{[isWork ? item.organization : item.provider,item.duration].filter(Boolean).join(' · ')}</p>
      {isWork ? <><p dir="auto">{item.responsibilities}</p><p dir="auto">{item.achievements}</p></> : <p dir="auto">{item.details}</p>}
    </div>;
  });
  const section=(heading,children)=><section className="resume-document-section" key={heading}><h3>{label(heading)}</h3>{children}</section>;
  const values=(fields,record)=>Object.entries(fields).filter(([key])=>record[key]?.trim()).map(([key,heading])=>
    <p key={key} dir="auto"><strong>{label(heading)} </strong>{record[key]}</p>);
  const order=draft.template==='skills' ? ['skills','summary','education','experience','extra'] : ['summary','skills','experience','education','extra'];
  const sections={
    summary:summary?.trim() && section('Professional summary',<p dir="auto">{summary}</p>),
    skills:present(skills) && section('Skills and interests',values(resumeSkills,skills)),
    experience:experience.some(present) && section('Work experience',rows(experience,'work')),
    education:education.some(present) && section('Education and training',rows(education,'training')),
    extra:present(extra) && section('Additional information',values(resumeExtras,extra)),
  };
  return <article className={'resume-document resume-template-'+draft.template} lang={language} aria-label={label('Résumé preview')}>
    {personal.name?.trim() && <h2 dir="auto">{personal.name}</h2>}
    {!!contact.length && <ul className="resume-contact">{contact.map((item,index)=><li key={index} dir="auto">{item}</li>)}</ul>}
    {order.map(key=>sections[key])}
  </article>;
}
