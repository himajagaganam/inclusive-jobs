import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { useDashboardData, useDashboardAction } from '../hooks/useDashboardData.js';
import { dashboardRequest } from '../services/dashboard.js';
import DashboardShell from '../components/dashboard/DashboardShell.jsx';
import { seekerNav } from '../components/dashboard/navigation.js';
import { Field, FormMessage } from '../components/dashboard/DashboardControls.jsx';
import Status from '../components/ui/Status.jsx';
import { ResumeField, ResumeEntries } from '../components/dashboard/ResumeFields.jsx';
import ResumeDocument from '../components/dashboard/ResumeDocument.jsx';
import { draftFromProfile, emptyResume, personalFields, resumeSkills, resumeSections, resumeTemplates,
  resumeExperience, resumeEducation, resumeExtras } from '../../../shared/resumes.mjs';
import { languages } from '../i18n/index.js';
import './resume.css';

const endpoint='/seeker/resumes';
const titles=['Fresher','Housekeeping worker','Waiter','Musician','Singer','Tailor','Retail worker','Cook','Teacher','Software developer','Freelancer'];
const groups={personal:'Personal information',skills:'Skills and interests',experience:'Work experience'};

function payload(draft, copy=false) {
  return { title:draft.title,template:draft.template,language:draft.language,content:draft.content,
    ...(draft.id && !copy ? {version:draft.version} : {}) };
}

export default function ResumeBuilderPage() {
  const { t,i18n }=useTranslation();
  const { user }=useAuth();
  const [params,setParams]=useSearchParams();
  const saved=useDashboardData(endpoint);
  const importing=['profile','profile-new'].includes(params.get('mode'));
  const profile=useDashboardData(importing ? '/seeker/profile' : null);
  const action=useDashboardAction();
  const [draft,setDraft]=useState(null);
  const [step,setStep]=useState(0);
  const [selected,setSelected]=useState([]);
  const [ready,setReady]=useState(false);
  const [remove,setRemove]=useState(null);
  const [overwrite,setOverwrite]=useState(false);
  const [role,setRole]=useState('');
  const [task,setTask]=useState('');
  const heading=useRef(null);
  const savedHeading=useRef(null);
  const dialog=useRef(null);
  const opener=useRef(null);
  const title=t('Résumé builder');
  usePageTitle(title);
  const importIntoDraft=params.get('mode')==='profile' && Boolean(draft);
  const showList=params.get('mode')==='saved';
  const imported=profile.data ? draftFromProfile(profile.data.profile,user.email) : null;

  useEffect(()=>{ if (draft && !importing && !showList) heading.current?.focus(); },[Boolean(draft),step,importing,showList]);
  useEffect(()=>{
    function change(event){ if (draft && !importing && !showList) setStep(current=>Math.max(0,Math.min(6,current+event.detail))); }
    window.addEventListener('resume-step',change);
    return ()=>window.removeEventListener('resume-step',change);
  },[Boolean(draft),importing,showList]);

  function begin(value=emptyResume(t('Untitled résumé'),i18n.resolvedLanguage), target=0) {
    setDraft(value);
    setStep(target);
    setParams({});
  }
  function content(key,value){setDraft(current=>({...current,content:{...current.content,[key]:value}}));}
  function nested(group,key,value){setDraft(current=>({...current,content:{...current.content,[group]:{...current.content[group],[key]:value}}}));}
  function save(){
    action.run(async()=>{
      const {resume}=await dashboardRequest(draft.id ? endpoint+'/'+draft.id : endpoint,
        {method:draft.id ? 'PATCH':'POST',data:payload(draft)});
      setDraft(current=>current===draft ? resume : {...current,id:resume.id,version:resume.version});
      saved.reload();
    },'Résumé saved.');
  }
  function load(id,target,duplicate=false){
    action.run(async()=>{
      const {resume}=await dashboardRequest(endpoint+'/'+id);
      if (duplicate) {
        const data=payload(resume,true);
        data.title=t('Copy of {{title}}',{title:resume.title}).slice(0,100);
        const {resume:copy}=await dashboardRequest(endpoint,{method:'POST',data});
        saved.reload();
        begin(copy,0);
      } else begin(resume,target);
    },duplicate ? 'Résumé duplicated.' : '');
  }
  function confirmDelete(row,event){
    opener.current=event.currentTarget;
    setRemove(row);
    dialog.current.showModal();
  }
  function startImport(createNew=false){
    setSelected([]);
    setOverwrite(false);
    setParams({mode:createNew ? 'profile-new' : 'profile'});
  }
  function applyImport(){
    const base=(importIntoDraft ? draft : null) ?? emptyResume(t('Untitled résumé'),i18n.resolvedLanguage);
    const merged={...base.content,...Object.fromEntries(selected.map(key=>[
      key, key==='experience' ? imported[key] : {...base.content[key],...Object.fromEntries(Object.entries(imported[key]).filter(([,value])=>value.trim()))},
    ]))};
    begin({...base,content:merged});
  }

  const {content:data}=draft ?? {};
  const documentName=draft?.content.personal.name?.trim();
  return <DashboardShell user={user} title={title} view="/seeker/resume-builder" items={seekerNav}>
    <div className="resume-workspace stage5-form">
      <FormMessage action={action} />
      {importing ? <section className="card detail-card stage5-form">
        <h2>{t('Review profile import')}</h2>
        <p>{t('Select the information you want to copy. Private accessibility information is excluded.')}</p>
        {profile.loading && <Status kind="loading" />}
        {profile.error && <Status kind="error" title={t(profile.error)} onRetry={profile.reload}/>}
        {imported && Object.entries(imported).map(([key,value])=>{
          const rows=Array.isArray(value) ? value.flatMap(item=>Object.values(item)) : Object.values(value);
          return <div key={key}><label className="check-field"><input type="checkbox" checked={selected.includes(key)}
            disabled={!rows.some(Boolean)} onChange={event=>setSelected(items=>event.target.checked ? [...items,key] : items.filter(item=>item!==key))}/>
            {t(groups[key])}</label><ul>{rows.filter(Boolean).map((text,index)=><li key={index} dir="auto">{text}</li>)}</ul></div>;
        })}
        {importIntoDraft && <label className="check-field"><input type="checkbox" checked={overwrite} onChange={event=>setOverwrite(event.target.checked)} />
          {t('I confirm the selected profile fields can replace my edits.')}</label>}
        <div className="button-row"><button className="button button-primary" type="button" disabled={!selected.length || (importIntoDraft && !overwrite)}
          onClick={applyImport}>{t('Import selected information')}</button>
          <button className="button button-outline" type="button" onClick={()=>setParams({})}>{t('Cancel')}</button></div>
      </section> : !draft || showList ? <>
        <p>{t('Create private résumés for any kind of work. Education and work experience are optional.')}</p>
        <div className="button-row">
          <button className="button button-primary" type="button" onClick={()=>begin()}>{t('Create new résumé')}</button>
          <button className="button button-outline" type="button" onClick={()=>startImport(true)}>{t('Create using my profile')}</button>
        </div>
        {draft && <button type="button" className="button button-outline" onClick={()=>setParams({})}>{t('Continue editing résumé')}</button>}
        <section aria-labelledby="saved-resumes"><h2 id="saved-resumes" ref={savedHeading} tabIndex={-1}>{t('My saved résumés')}</h2>
          {saved.loading && <Status kind="loading" />}
          {saved.error && <Status kind="error" title={t(saved.error)} onRetry={saved.reload}/>}
          {saved.data && !saved.data.resumes.length && <p>{t('You have no saved résumés.')}</p>}
          <ul className="stage5-list">{saved.data?.resumes.map(row=><li key={row.id}>
            <div><h3 dir="auto">{row.title}</h3><p>{new Intl.DateTimeFormat(i18n.resolvedLanguage,{dateStyle:'medium'}).format(new Date(row.updated_at))}</p></div>
            <div className="button-row">
              <button className="button button-outline" disabled={action.busy} type="button" onClick={()=>load(row.id,0)}>{t('Edit résumé')}</button>
              <button className="button button-outline" disabled={action.busy} type="button" onClick={()=>load(row.id,6)}>{t('Preview résumé')}</button>
              <button className="button button-outline" disabled={action.busy} type="button" onClick={()=>load(row.id,0,true)}>{t('Duplicate résumé')}</button>
              <button className="button button-outline" disabled={action.busy} type="button" onClick={event=>confirmDelete(row,event)}>{t('Delete résumé')}</button>
            </div>
          </li>)}</ul>
        </section>
      </> : <section className="card detail-card stage5-form resume-editor">
        <div className="resume-editor-chrome">
          <p>{t('Step {{step}} of {{total}}',{step:step+1,total:resumeSections.length})}</p>
          <h2 ref={heading} tabIndex={-1}>{t(resumeSections[step][1])}</h2>
        </div>
        {step===0 && <>
          <ResumeField label="Résumé title" value={draft.title} limit={100} update={value=>setDraft({...draft,title:value})}/>
          {Object.entries(personalFields).map(([key,[label,limit]])=><ResumeField key={key} label={label} limit={limit}
            type={key==='email' ? 'email' : key==='phone' ? 'tel':'text'} value={data.personal[key]} update={value=>nested('personal',key,value)} />)}
          <button type="button" className="button button-outline" onClick={()=>startImport()}>{t('Review profile import')}</button>
        </>}
        {step===1 && <>
          <ResumeField label="Professional summary" value={data.summary} limit={1600} multiline dictation language={draft.language} update={value=>content('summary',value)}/>
          <Field label="Role for an optional suggestion">{id=><input id={id} list="resume-role-examples" maxLength={120} value={role} onChange={event=>setRole(event.target.value)}/>}</Field>
          <datalist id="resume-role-examples">{titles.map(item=><option key={item} value={t(item)}/>)}</datalist>
          <button type="button" className="button button-outline" disabled={!role.trim() || Boolean(data.summary)} onClick={()=>
            content('summary',t('Seeking an opportunity as {{role}}.',{role:role.trim()}))}>{t('Suggest career objective')}</button>
          <button type="button" className="button button-outline" disabled={!role.trim() || Boolean(data.summary) || !Object.values(data.skills).some(value=>value.trim())}
            onClick={()=>content('summary',t('Interested in {{role}} work. Skills I can bring include {{skills}}.',{
              role:role.trim(),skills:Object.values(data.skills).filter(value=>value.trim()).join(', ').slice(0,1100),
            }))}>{t('Suggest summary from my skills')}</button>
          <p>{t('Suggestions use your own information and remain editable.')}</p>
        </>}
        {step===2 && <>
          <p>{t('Include skills from paid work, training, creative projects or everyday experience.')}</p>
          {Object.entries(resumeSkills).map(([key,label])=><ResumeField key={key} label={label} multiline value={data.skills[key]}
            update={value=>nested('skills',key,value)} />)}
          <button type="button" className="button button-outline" disabled={!data.skills.practical?.trim() || data.skills.practical.startsWith(t('Practical experience with'))}
            onClick={()=>nested('skills','practical',t('Practical experience with')+' '+data.skills.practical.trim().slice(0,1100))}>{t('Describe my practical skills')}</button>
        </>}
        {step===3 && <>
          <p>{t('Include informal, freelance, self-employed or volunteer work if relevant.')}</p>
          <ResumeEntries values={data.experience} fields={resumeExperience} language={draft.language} heading="Add work experience" update={value=>content('experience',value)} />
          <ResumeField label="Task you performed" limit={300} value={task} update={setTask}/>
          <button className="button button-outline" type="button" disabled={!task.trim() || data.experience.length>=12}
            onClick={()=>{content('experience',[...data.experience,{responsibilities:t('Worked on {{task}}.',{task:task.trim()})}]);setTask('');}}>{t('Suggest responsibility from my task')}</button>
        </>}
        {step===4 && <>
          <p>{t('Include education, training, workshops, certifications or apprenticeships that apply.')}</p>
          <ResumeEntries values={data.education} fields={resumeEducation} language={draft.language} heading="Add education or training" update={value=>content('education',value)} />
        </>}
        {step===5 && Object.entries(resumeExtras).map(([key,label])=><ResumeField key={key} label={label} multiline={key!=='portfolio'}
          limit={key==='portfolio' ? 300:1200} value={data.extra[key]} update={value=>nested('extra',key,value)} />)}
        {step===6 && <>
          <div className="stage5-grid resume-editor-chrome">
            <Field label="Résumé template">{id=><select id={id} value={draft.template} onChange={event=>setDraft({...draft,template:event.target.value})}>
              {Object.entries(resumeTemplates).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}
            </select>}</Field>
            <Field label="Résumé document language">{id=><select id={id} value={draft.language} onChange={event=>setDraft({...draft,language:event.target.value})}>
              {Object.entries(languages).map(([key,label])=><option key={key} value={key} lang={key}>{label}</option>)}
            </select>}</Field>
          </div>
          <p className="resume-editor-chrome">{t('Review the text below. In the print dialog, choose Save as PDF and turn off headers and footers.')}</p>
          <ResumeDocument draft={draft} onReady={setReady}/>
        </>}
        <div className="button-row resume-editor-chrome">
          {step>0 && <button type="button" className="button button-outline" disabled={action.busy} onClick={()=>setStep(step-1)}>{t('Back')}</button>}
          {step<6 && <button type="button" className="button button-primary" disabled={action.busy} onClick={()=>setStep(step+1)}>{t('Next step')}</button>}
          <button type="button" className="button button-outline" disabled={action.busy || !draft.title.trim()} onClick={save}>{t('Save draft')}</button>
          {step<6 && <button type="button" className="button button-outline" disabled={action.busy} onClick={()=>setStep(6)}>{t('Preview résumé')}</button>}
          {step===6 && <button type="button" className="button button-primary" disabled={!ready || !documentName} onClick={()=>window.print()}>{t('Print / Save as PDF')}</button>}
          <button type="button" className="button button-outline" onClick={()=>setParams({mode:'saved'})}>{t('My saved résumés')}</button>
          <Link className="button button-outline" to="/seeker/dashboard">{t('Go to your dashboard')}</Link>
        </div>
      </section>}
      <dialog ref={dialog} className="access-dialog" aria-labelledby="resume-delete-title" onClose={()=>opener.current?.focus()}>
        <h2 id="resume-delete-title">{t('Delete résumé')}</h2>
        <p>{t('Delete this private draft permanently?')}</p>
        <div className="button-row">
          <button className="button button-outline" autoFocus type="button" onClick={()=>dialog.current.close()}>{t('Cancel')}</button>
          <button className="button button-primary" type="button" disabled={!remove || action.busy} onClick={()=>action.run(async()=>{
            await dashboardRequest(endpoint+'/'+remove.id,{method:'DELETE',data:{confirm:true}});
            opener.current=null;
            dialog.current.close();
            savedHeading.current?.focus();
            saved.reload();
          },'Résumé deleted.')}>{t('Confirm deletion')}</button>
        </div>
      </dialog>
    </div>
  </DashboardShell>;
}
