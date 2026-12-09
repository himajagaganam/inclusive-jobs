import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { useJobs } from '../../hooks/useJobs.js';
import { dashboardRequest } from '../../services/dashboard.js';
import Status from '../ui/Status.jsx';
import { Choice, FormMessage } from './DashboardControls.jsx';
import { CandidateSnapshot, ConfirmCheck, formatDate, SubmitButton, TextArea } from './RecruitmentControls.jsx';

const consentStatuses = { pending:'Consent pending', active:'Consent active', revoked:'Consent revoked' };
const activities = {
  assistance_requested:'Assistance requested', assistance_granted:'Consent granted',
  assistance_revoked:'Consent revoked', assistance_suggested:'Job suggested',
};

function CandidateAssistance() {
  const { t,i18n } = useTranslation();
  const state = useDashboardData('/seeker/assistance');
  const providers = useDashboardData('/seeker/assistance/ngos');
  const action = useDashboardAction();
  const submit = (path,method,data) => action.run(async()=>{
    await dashboardRequest(path,{ method,data });
    state.reload();
  });
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (!state.data) return <Status kind="loading" />;
  const { consents,suggestions,activity } = state.data;
  const organizations = Object.fromEntries((providers.data?.organizations ?? []).map(ngo=>[ngo.id,ngo.name]));
  return <div className="stage5-form">
    <FormMessage action={action} />
    <section className="card detail-card stage5-panel">
      <h2>{t('NGO assistance')}</h2>
      <p>{t('You choose an NGO and decide what it can see. Only you can submit your applications.')}</p>
      {providers.error && <Status kind="error" title={t(providers.error)} onRetry={providers.reload} />}
      {providers.loading && <Status kind="loading" />}
      {providers.data && !Object.keys(organizations).length && <p>{t('No verified NGOs are available.')}</p>}
      {!!Object.keys(organizations).length && <form className="stage5-form" onSubmit={event=>{
        event.preventDefault();
        submit('/seeker/assistance','POST',{ organization_id:Number(new FormData(event.currentTarget).get('organization_id')) });
      }}>
        <Choice label="Verified NGO" name="organization_id" entries={organizations} translateOptions={false} optional required />
        <SubmitButton action={action} label="Request assistance" />
      </form>}
    </section>
    <section className="card detail-card stage5-panel">
      <h2>{t('Assistance relationships')}</h2>
      {!consents.length && <p>{t('You have no assistance relationships yet.')}</p>}
      <ul className="stage5-list">{consents.map(record=><li key={record.id}>
        <div><strong dir="auto">{record.ngo}</strong><p>{t(consentStatuses[record.status])}</p>
          {record.status==='active' && <p>{t(record.share_profile?'Limited profile shared':'Job suggestions only')}</p>}</div>
        {record.status==='pending' && <form className="stage5-form" onSubmit={event=>{
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          submit(`/seeker/assistance/${record.id}`,'PATCH',{ decision:'grant',share_profile:data.has('profile'),confirm:data.has('confirm') });
        }}>
          <p>{t('Permission allows job suggestions. Profile sharing is optional and excludes contact and accessibility needs.')}</p>
          <label className="check-field"><input type="checkbox" name="profile" />{t('Share my work profile with this NGO')}</label>
          <ConfirmCheck label="I agree to grant this limited consent." />
          <SubmitButton action={action} label="Grant consent" />
        </form>}
        {record.status!=='revoked' && <form className="stage5-form" onSubmit={event=>{
          event.preventDefault();
          submit(`/seeker/assistance/${record.id}`,'PATCH',{ decision:'revoke',confirm:new FormData(event.currentTarget).has('confirm') });
        }}>
          <ConfirmCheck label="I confirm that I want to revoke access." />
          <SubmitButton action={action} label="Revoke consent" />
        </form>}
      </li>)}</ul>
    </section>
    <section className="card detail-card stage5-panel">
      <h2>{t('Suggested jobs')}</h2>
      {!suggestions.length && <p>{t('No job suggestions yet.')}</p>}
      <ul className="stage5-list">{suggestions.map(item=><li key={item.id}>
        <div><h3 dir="auto">{item.title}</h3><p>{item.ngo}</p>{item.note && <p dir="auto">{item.note}</p>}</div>
        <div className="button-row">
          <Link className="button button-outline" to={`/jobs/${item.job_id}`}>{t('View Details')}</Link>
          <Link className="button button-primary" to={`/jobs/${item.job_id}/apply?suggestion=${item.id}`}>{t('Review suggested application')}</Link>
        </div>
      </li>)}</ul>
    </section>
    <section className="card detail-card stage5-panel">
      <h2>{t('Assistance activity')}</h2>
      <ul className="stage5-list">{activity.map(item=><li key={item.id}><span>{t(activities[item.action])} · {item.ngo}</span>
        <time dateTime={item.created_at}>{formatDate(item.created_at,i18n.resolvedLanguage)}</time></li>)}</ul>
    </section>
  </div>;
}

function SharedProfile({ id }) {
  const { t } = useTranslation();
  const state = useDashboardData(`/ngo/assistance/${id}/profile`);
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (state.loading) return <Status kind="loading" />;
  return <CandidateSnapshot profile={state.data?.profile} />;
}

function NgoAssistance() {
  const { t } = useTranslation();
  const state = useDashboardData('/ngo/assistance');
  const opportunities = useJobs();
  const action = useDashboardAction();
  const [opened,setOpened] = useState(null);
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (state.loading) return <Status kind="loading" />;
  const { consents } = state.data;
  const jobs = Object.fromEntries((opportunities.data ?? []).filter(job=>!job.is_demo && job.availability==='open').map(job=>[job.id,job.title]));
  return <section className="card detail-card stage5-panel">
    <h2>{t('NGO assistance')}</h2>
    <p>{t('Only active consent grants access. Candidates review suggestions and submit their own applications.')}</p>
    <FormMessage action={action} />
    {!consents.length && <p>{t('There are no active assistance relationships.')}</p>}
    <button type="button" className="button button-outline" onClick={()=>{setOpened(null);state.reload();}}>{t('Refresh assistance list')}</button>
    <ul className="stage5-list">{consents.map(consent=><li key={consent.id}>
      <div><h3>{t('Consent reference')}: #{consent.id}</h3><p>{t(consent.share_profile?'Limited profile shared':'Job suggestions only')}</p>
        {consent.share_profile && <button type="button" className="button button-outline" onClick={()=>setOpened(opened===consent.id?null:consent.id)}>
          {t(opened===consent.id?'Hide shared profile':'View shared profile')}</button>}
        {opened===consent.id && <SharedProfile id={consent.id} />}
      </div>
      {!!Object.keys(jobs).length && <form className="stage5-form" onSubmit={event=>{
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        action.run(()=>dashboardRequest(`/ngo/assistance/${consent.id}/suggestions`,
          { method:'POST',data:{job_id:Number(data.get('job_id')),note:data.get('note')} }),'Job suggestion sent.');
      }}>
        <Choice label="Job to suggest" name="job_id" optional required translateOptions={false} entries={jobs} />
        <TextArea label="Preparation note (optional)" name="note" />
        <SubmitButton action={action} label="Suggest job" />
      </form>}
      {!opportunities.loading && !Object.keys(jobs).length && <p>{t('No open jobs to suggest yet.')}</p>}
    </li>)}</ul>
  </section>;
}

export default function AssistanceDashboard({ ngo }) {
  return ngo ? <NgoAssistance /> : <CandidateAssistance />;
}
