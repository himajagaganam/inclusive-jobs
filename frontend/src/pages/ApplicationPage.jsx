import { useState } from 'react';
import VoiceInput from '../components/assistant/VoiceInput.jsx';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CandidateSnapshot, ConfirmCheck, SubmitButton } from '../components/dashboard/RecruitmentControls.jsx';
import { FormMessage } from '../components/dashboard/DashboardControls.jsx';
import Status from '../components/ui/Status.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { useDashboardAction, useDashboardData } from '../hooks/useDashboardData.js';
import { jobLocation } from '../utils/jobs.js';
import { dashboardRequest } from '../services/dashboard.js';

export default function ApplicationPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useDashboardData(`/jobs/${encodeURIComponent(id)}/application-preview`);
  const action = useDashboardAction();
  const [introduction, setIntroduction] = useState('');
  usePageTitle(t('Apply for job'));
  const suggestion = params.get('suggestion');
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    action.run(async () => {
      const result = await dashboardRequest(`/jobs/${encodeURIComponent(id)}/applications`, { method:'POST',data:{
        version:state.data.version, confirm:data.has('confirm'), introduction:data.get('introduction'),
        ...(suggestion ? { suggestion_id:Number(suggestion) } : {}),
      } });
      navigate(`/seeker/dashboard?view=application&id=${result.id}`);
    });
  }

  return <div className="container section">
    <Link className="card-link back-link" to={`/jobs/${id}`}>{t('Back to job details')}</Link>
    <h1 className="page-heading">{t('Apply for job')}</h1>
    {state.error && <Status kind="error" title={t(state.error)} onRetry={state.reload} />}
    {state.loading && <Status kind="loading" />}
    {state.data && <section className="card detail-card stage5-panel">
      <h2 dir="auto">{state.data.job.title}</h2>
      <p>{state.data.job.provider} · {jobLocation(state.data.job.location, t)}</p>
      {state.data.existing ? <Link className="button button-primary" to={`/seeker/dashboard?view=application&id=${state.data.existing}`}>{t('View your application')}</Link> : <>
        <h3>{t('Information shared with this job provider')}</h3>
        <CandidateSnapshot profile={state.data.profile} />
        <p>{t('Your private contact and accessibility preferences are excluded. You can share an accommodation request separately.')}</p>
        <p>{t('A résumé, disability certificate, formal education and prior employment are optional. File attachments are unavailable.')}</p>
        <Link className="card-link" to="/seeker/dashboard?view=profile">{t('Edit your profile')}</Link>
        <form onSubmit={submit} className="stage5-form" aria-busy={action.busy}>
          <label className="field">{t('Introduction (optional)')}
            <textarea name="introduction" maxLength={2000} value={introduction}
              onChange={event => setIntroduction(event.target.value)} />
          </label>
          <VoiceInput microphoneLabel="Dictate introduction"
            onTranscript={transcript => setIntroduction(current => [current, transcript].filter(Boolean).join(' ').slice(0, 2000))} />
          {suggestion && <p>{t('This application includes the NGO suggestion you chose.')}</p>}
          <ConfirmCheck label="I reviewed the information above and agree to share it." />
          <FormMessage action={action} />
          <SubmitButton action={action} label="Submit application" />
        </form>
      </>}
    </section>}
  </div>;
}
