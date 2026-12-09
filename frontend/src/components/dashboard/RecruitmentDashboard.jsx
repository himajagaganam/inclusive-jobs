import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { accommodationStatuses, accommodationTypes, applicationStatuses, providerTransitions } from '../../../../shared/recruitment.mjs';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import Status from '../ui/Status.jsx';
import { Choice, Counts, Field, FormMessage } from './DashboardControls.jsx';
import { ApplicationStatus, CandidateSnapshot, ConfirmCheck, formatDate, interviewTypes, reportReasons, SubmitButton, TextArea } from './RecruitmentControls.jsx';

const terminal = ['withdrawn','rejected','offer_accepted','offer_declined'];

function InterviewForm({ interview, run, action, path }) {
  const { t } = useTranslation();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const scheduled = interview?.status === 'scheduled';
  const date = scheduled ? new Date(interview.starts_at) : null;
  const localValue = date ? new Date(date.valueOf() - date.getTimezoneOffset()*60000).toISOString().slice(0,16) : '';
  return <form className="stage5-form" onSubmit={event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(path,scheduled?'PATCH':'POST',{ ...data, starts_at:new Date(data.starts_at).toISOString(), time_zone:zone });
  }}>
    <div className="stage5-grid">
      <Field label="Interview date and time">{id => <input id={id} name="starts_at" type="datetime-local" defaultValue={localValue} required />}</Field>
      <Choice label="Interview type" name="interview_type" entries={interviewTypes} value={interview?.interview_type ?? 'online'} />
    </div>
    <p>{t('Time zone')}: <bdi>{zone}</bdi></p>
    <TextArea label="Location or meeting instructions" name="instructions" required defaultValue={interview?.instructions} />
    <Field label="HTTPS meeting link (optional)">{id => <input id={id} name="meeting_url" type="url" maxLength={500} defaultValue={interview?.meeting_url ?? ''} />}</Field>
    <TextArea label="Interview accessibility arrangements" name="arrangements" defaultValue={interview?.arrangements} />
    <div className="button-row">
      <SubmitButton action={action} label={scheduled?'Reschedule interview':'Schedule interview'} />
      {scheduled && <button type="button" className="button button-outline" disabled={action.busy}
        onClick={()=>run(path,'PATCH',{ cancel:true })}>{t('Cancel interview')}</button>}
    </div>
  </form>;
}

function ReviewActions({ application, run, action, path }) {
  const [status,setStatus] = useState('');
  const { t } = useTranslation();
  const transitions = providerTransitions[application.status] ?? [];
  if (!transitions.length) return null;
  return <form className="stage5-form" onSubmit={event=>{
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(path,'PATCH',{ status, ...(status==='offered' ? { offer_terms:data.get('offer_terms') } : {}) });
  }}>
    <Choice label="Change application status" name="status" value={status} optional required
      onChange={event=>setStatus(event.target.value)}
      entries={Object.fromEntries(transitions.map(key=>[key,key==='offered'?'Send offer':applicationStatuses[key]]))} />
    {status==='offered' && <TextArea label="Offer details" name="offer_terms" max={2000} required />}
    <SubmitButton action={action} label={status==='offered'?'Send offer':'Update status'} />
    {!status && <span className="muted">{t('Choose a valid option.')}</span>}
  </form>;
}

function AccommodationPanel({ items, provider, disabled, run, action, path }) {
  const { t } = useTranslation();
  return <section className="card detail-card stage5-panel">
    <h2>{t('Accommodation requests')}</h2>
    {!items.length && <p>{t('No accommodation requests yet.')}</p>}
    <ul className="stage5-list">{items.map(item=><li key={item.id}>
      <div><strong>{t(accommodationTypes[item.category])}</strong>
        <span className="badge">{t(accommodationStatuses[item.status])}</span>
        {item.requested_adjustment !== accommodationTypes[item.category] && <p dir="auto">{item.requested_adjustment}</p>}
        {item.response_note && <p dir="auto">{item.response_note}</p>}
      </div>
      {!provider && item.status!=='withdrawn' && <button type="button" className="button button-outline" disabled={action.busy}
        onClick={()=>run(`/seeker/accommodations/${item.id}`,'PATCH',{status:'withdrawn'})}>{t('Withdraw request')}</button>}
      {provider && !disabled && !['withdrawn','accepted','declined','approved','fulfilled'].includes(item.status) &&
        <form className="stage5-form" onSubmit={event=>{
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.currentTarget));
          run(`/employer/accommodations/${item.id}`,'PATCH',data);
        }}>
          <Choice label="Accommodation response" name="status" optional required entries={{
            acknowledged:'Acknowledged', accepted:'Accepted', alternative_proposed:'Alternative proposed', declined:'Declined',
          }} />
          <TextArea label="Response or alternative details" name="note" />
          <SubmitButton action={action} label="Send response" />
        </form>}
    </li>)}</ul>
    {!provider && !disabled && <form className="stage5-form" onSubmit={event=>{
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      run(`${path}/accommodations`,'POST',{ category:data.get('category'), details:data.get('details'), share:data.has('share') });
    }}>
      <Choice label="Accommodation type" name="category" entries={accommodationTypes} optional required />
      <TextArea label="What would help? Avoid including a diagnosis." name="details" />
      <ConfirmCheck name="share" label="Share this request with the job provider." />
      <SubmitButton action={action} label="Send accommodation request" />
    </form>}
  </section>;
}

function WithdrawalDialog({ run, action, path }) {
  const { t } = useTranslation();
  const opener = useRef(null);
  const dialog = useRef(null);
  const titleId = useId();
  return <>
    <button ref={opener} type="button" className="button button-outline" disabled={action.busy}
      onClick={()=>dialog.current.showModal()}>{t('Withdraw application')}</button>
    <dialog ref={dialog} className="access-dialog" aria-labelledby={titleId} onClose={()=>opener.current?.focus()}>
      <h2 id={titleId}>{t('Withdraw application')}</h2>
      <form className="stage5-form" onSubmit={event=>{
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        dialog.current.close();
        run(`${path}/withdraw`,'POST',{ note:data.get('note'),confirm:data.has('confirm') });
      }}>
        <p>{t('Withdrawal ends this application. The recruitment history is kept.')}</p>
        <TextArea label="Withdrawal note (optional)" name="note" max={500} />
        <ConfirmCheck label="I confirm that I want to withdraw this application." />
        <div className="button-row">
          <SubmitButton action={action} label="Confirm withdrawal" />
          <button type="button" className="button button-outline" onClick={()=>dialog.current.close()}>{t('Close')}</button>
        </div>
      </form>
    </dialog>
  </>;
}

function CandidateActions({ app, run, action, path }) {
  const { t } = useTranslation();
  if (terminal.includes(app.status)) return null;
  return <div className="stage5-form">
    {app.status === 'offered' && <form onSubmit={event=>{
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      run(`${path}/offer-response`,'POST',{ decision:data.get('decision'), confirm:data.has('confirm') });
    }} className="stage5-form">
      <Choice label="Offer decision" name="decision" entries={{ accept:'Accept offer', decline:'Decline offer' }} optional required />
      <ConfirmCheck label="I confirm my offer decision." />
      <SubmitButton action={action} label="Send offer response" />
    </form>}
    <WithdrawalDialog run={run} action={action} path={path} />
  </div>;
}

function ApplicationDetail({ id, provider }) {
  const { t,i18n } = useTranslation();
  const path = `/${provider?'employer':'seeker'}/applications/${encodeURIComponent(id)}`;
  const state = useDashboardData(path);
  const action = useDashboardAction();
  function run(url,method,data) {
    action.run(async()=>{ await dashboardRequest(url,{ method,data }); state.reload(); });
  }
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (!state.data) return <Status kind="loading" />;
  const { application:app, history, interview, accommodations } = state.data;
  return <div className="stage5-form">
    <Link className="card-link" to={provider?'?view=recruitment':'?view=applications'}>{t('Back to applications')}</Link>
    <FormMessage action={action} />
    <section className="card detail-card stage5-panel">
      <h2 dir="auto">{app.title}</h2><p>{app.provider} · {app.location}</p>
      <ApplicationStatus status={app.status} />
      <p>{t('Application date')}: {formatDate(app.created_at,i18n.resolvedLanguage)}</p>
      {app.assisted_by && <p>{t('Assisted by')}: <bdi>{app.assisted_by}</bdi></p>}
      <h3>{t('Candidate-shared information')}</h3><CandidateSnapshot profile={app.candidate_snapshot} />
      {app.introduction && <p dir="auto">{app.introduction}</p>}
      {app.offer_terms && <><h3>{t('Offer details')}</h3><p dir="auto">{app.offer_terms}</p></>}
      {app.withdrawal_note && <p><strong>{t('Withdrawal note (optional)')}: </strong><span dir="auto">{app.withdrawal_note}</span></p>}
      {provider ? <ReviewActions key={app.status} application={app} run={run} action={action} path={`${path}/status`} />
        : <CandidateActions app={app} run={run} action={action} path={path} />}
    </section>
    <section className="card detail-card stage5-panel">
      <h2>{t('Application history')}</h2>
      {!history.length && <p>{t('No status history is available.')}</p>}
      <ol className="stage5-list">{history.map(item=><li key={item.id}><ApplicationStatus status={item.status} />
        <time dateTime={item.created_at}>{formatDate(item.created_at,i18n.resolvedLanguage)}</time></li>)}</ol>
    </section>
    <section className="card detail-card stage5-panel">
      <h2>{t('Interview details')}</h2>
      {!interview && <p>{t('No interview scheduled yet.')}</p>}
      {interview && <>
        <p><strong>{t(interview.status==='cancelled'?'Interview cancelled':interviewTypes[interview.interview_type])}</strong></p>
        <p><time dateTime={interview.starts_at}>{formatDate(interview.starts_at,i18n.resolvedLanguage,{timeZone:interview.time_zone})}</time> · <bdi>{interview.time_zone}</bdi></p>
        <p dir="auto">{interview.instructions}</p>
        {interview.arrangements && <p dir="auto">{interview.arrangements}</p>}
        {interview.meeting_url && interview.status==='scheduled' &&
          <a className="card-link" href={interview.meeting_url} rel="noreferrer">{t('Open online meeting link')}</a>}
        {interview.reschedule_message && <p><strong>{t('Rescheduling request')}: </strong><span dir="auto">{interview.reschedule_message}</span></p>}
      </>}
      {provider && ['shortlisted','interview_scheduled'].includes(app.status) &&
        <InterviewForm interview={interview} run={run} action={action} path={`${path}/interview`} />}
      {!provider && app.status==='interview_scheduled' && interview?.status==='scheduled' &&
        <form className="stage5-form" onSubmit={event=>{
          event.preventDefault();
          run(`${path}/reschedule`,'POST',{ message:new FormData(event.currentTarget).get('message') });
        }}>
          <TextArea label="Ask for a different interview time" name="message" max={1000} required />
          <SubmitButton action={action} label="Request rescheduling" />
        </form>}
    </section>
    <AccommodationPanel items={accommodations} provider={provider} disabled={terminal.includes(app.status)} run={run} action={action} path={path} />
    <section className="card detail-card stage5-panel"><details><summary>{t('Report a recruitment concern')}</summary>
      <form className="stage5-form" onSubmit={event=>{
        event.preventDefault();
        run(`/applications/${id}/report`,'POST',{ reason:new FormData(event.currentTarget).get('reason') });
      }}>
        <Choice label="Reason for report" name="reason" entries={reportReasons} optional required />
        <SubmitButton action={action} label="Send report" />
      </form>
    </details></section>
  </div>;
}

function Applications({ provider, job }) {
  const { t,i18n } = useTranslation();
  const [filter,setFilter] = useState('');
  const [jobFilter,setJobFilter] = useState(job ?? '');
  const providerJobs = useDashboardData(provider ? '/employer/jobs' : null);
  useEffect(()=>setJobFilter(job ?? ''),[job]);
  const path = provider
    ? (jobFilter ? `/employer/jobs/${encodeURIComponent(jobFilter)}/applications` : '/employer/applications') : '/seeker/applications';
  const state = useDashboardData(path);
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (!state.data) return <Status kind="loading" />;
  const rows = state.data.applications.filter(app=>!filter || app.status===filter);
  const statusKeys = ['submitted','under_review','shortlisted','interview_scheduled','selected','offered','offer_accepted','rejected'];
  return <section className="card detail-card stage5-panel">
    <h2>{t(provider?'Applications received':'My applications')}</h2>
    {provider && <Counts data={statusKeys.map(key=>[applicationStatuses[key],state.data.stats[key] ?? 0])} />}
    <div className="stage5-grid">
      {provider && providerJobs.data && <Choice label="Filter by job" name="job" value={jobFilter} optional
        onChange={event=>setJobFilter(event.target.value)} entries={Object.fromEntries(providerJobs.data.jobs.map(job=>[job.id,job.title]))}
        translateOptions={false} />}
      <Choice label="Filter by status" name="status" value={filter} optional onChange={event=>setFilter(event.target.value)} entries={applicationStatuses} />
    </div>
    {!rows.length && <p>{t('No applications in this view yet.')}</p>}
    <ul className="stage5-list">{rows.map(app=><li key={app.id}>
      <div><h3 dir="auto">{app.title}</h3><p>{provider?app.candidate_name:app.provider} · {app.location}</p>
        <p><time dateTime={app.created_at}>{formatDate(app.created_at,i18n.resolvedLanguage)}</time></p><ApplicationStatus status={app.status} /></div>
      <Link className="button button-outline" to={`?view=application&id=${app.id}`}>{t('View application')}</Link>
    </li>)}</ul>
  </section>;
}

export default function RecruitmentDashboard({ provider, id, job }) {
  return id ? <ApplicationDetail key={id} provider={provider} id={id} /> : <Applications provider={provider} job={job} />;
}
