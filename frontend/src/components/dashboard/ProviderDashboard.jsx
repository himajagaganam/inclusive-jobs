import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { providerTypes } from '../../../../shared/marketplace.mjs';
import Status from '../ui/Status.jsx';
import JobEditor from './JobEditor.jsx';
import { Choice, Counts, Field, FormMessage, states } from './DashboardControls.jsx';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import { verificationLabels } from '../../utils/jobs.js';

const statuses = ['draft', 'pending', 'published', 'paused', 'closed', 'rejected', 'expired'];
export const providerNav = [
  ['Post a job', 'post'], ['My jobs', 'jobs'], ['Draft jobs', 'draft'], ['Published jobs', 'published'],
  ['Pending review', 'pending'], ['Paused jobs', 'paused'], ['Closed jobs', 'closed'],
  ['Provider profile', 'profile'], ['Notifications', 'notifications'],
  ['Recruitment', 'recruitment'],
];

function ProviderProfile({ provider, role, reload }) {
  const { t } = useTranslation();
  const action = useDashboardAction();
  function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    action.run(async () => {
      await dashboardRequest('/employer/profile', { method: 'PUT', data });
      reload();
    });
  }
  const types = Object.fromEntries(Object.entries(providerTypes).filter(([key]) => (key === 'ngo') === (role === 'ngo')));

  return <section className="card detail-card stage5-panel">
    <h2>{t('Provider profile')}</h2>
    <p>{t('Verification')}: {t(verificationLabels[provider.verification_status])}</p>
    <p>{t('Changing your display name, city, or provider type requires verification again.')}</p>
    <form className="stage5-form" onSubmit={submit}>
      <Field label="Provider display name">{id => <input id={id} name="name" defaultValue={provider.name} required maxLength={160} />}</Field>
      <Choice label="Job provider type" name="provider_type" entries={types} value={provider.provider_type} />
      <Field label="City" hint="Do not include a home address or private contact details.">{(id, hint) => <input id={id} aria-describedby={hint} name="city" defaultValue={provider.city ?? ''} maxLength={100} />}</Field>
      <Field label="Provider description">{id => <textarea id={id} name="description" maxLength={1200} defaultValue={provider.description ?? ''} />}</Field>
      <Field label="Private contact email (optional)">{id => <input id={id} type="email" name="private_contact_email" maxLength={254} defaultValue={provider.private_contact_email ?? ''} />}</Field>
      <FormMessage action={action} />
      <button className="button button-primary" disabled={action.busy}>{t('Save profile')}</button>
    </form>
  </section>;
}

function JobList({ rows, verified, reload }) {
  const { t } = useTranslation();
  const action = useDashboardAction();
  const change = (job, operation) => action.run(async () => {
    await dashboardRequest(`/employer/jobs/${job.id}/${operation}`, { method: 'POST' });
    reload();
  }, operation === 'publish' ? 'Job submitted for review.' : 'Changes saved.');
  return <section className="card detail-card stage5-panel">
    <h2>{t('My jobs')}</h2>
    <FormMessage action={action} />
    {!rows.length && <p>{t('No jobs in this view yet.')}</p>}
    <ul className="stage5-list">
      {rows.map(job => <li key={job.id}>
        <div><h3 dir="auto">{job.title}</h3><span className="badge">{t(states[job.status])}</span></div>
        {!job.is_demo && <div className="button-row">
          <Link className="button button-outline" to={`?view=edit&id=${job.id}`}>{t('Edit job')}</Link>
          <Link className="button button-outline" to={`?view=recruitment&job=${job.id}`}>{t('Applications received')}</Link>
          {verified && job.publication_status === 'draft' && job.status !== 'pending' &&
            <button className="button button-primary" disabled={action.busy} onClick={() => change(job, 'publish')}>{t('Submit for review')}</button>}
          {job.publication_status === 'published' &&
            <button className="button button-outline" disabled={action.busy} onClick={() => change(job, 'pause')}>{t('Pause job')}</button>}
          {verified && ['paused', 'closed'].includes(job.publication_status) && job.moderation_status === 'visible' &&
            <button className="button button-outline" disabled={action.busy} onClick={() => change(job, 'reopen')}>{t('Reopen job')}</button>}
          {job.publication_status !== 'closed' &&
            <button className="button button-outline" disabled={action.busy} onClick={() => change(job, 'close')}>{t('Close job')}</button>}
          {job.status === 'published' && <Link className="button button-outline" to={`/jobs/${job.id}`}>{t('View Details')}</Link>}
        </div>}
      </li>)}
    </ul>
  </section>;
}

export default function ProviderDashboard({ view, id, role, navigate }) {
  const { t } = useTranslation();
  const overview = useDashboardData('/employer/jobs');
  const selected = useDashboardData(view === 'edit' && id ? `/employer/jobs/${encodeURIComponent(id)}` : null);
  const facilities = useDashboardData(['post', 'edit'].includes(view) ? '/employer/facilities' : null);
  const failed = [overview, selected, facilities].find(result => result.error);
  if (failed) return <Status kind="error" title={t(failed.error)} onRetry={failed.reload} />;
  if (overview.loading || selected.loading || facilities.loading) return <Status kind="loading" />;
  if (!overview.data || (view === 'edit' && !selected.data)) return <Status title={t('Job not found')} />;
  const { provider, jobs, stats } = overview.data;
  const verified = provider.verification_status === 'verified';
  if (view === 'profile') return <ProviderProfile provider={provider} role={role} reload={overview.reload} />;
  if (view === 'post' || view === 'edit') return <JobEditor key={selected.data?.job.id ?? 'new'} job={selected.data?.job}
    facilities={facilities.data.facilities} verified={verified} onSaved={() => { overview.reload(); navigate('jobs'); }} />;
  if (view !== 'overview') return <JobList rows={view === 'jobs' ? jobs : jobs.filter(job => job.status === view)} verified={verified} reload={overview.reload} />;
  return <div className="dashboard-content">
    <section className="card detail-card stage5-panel">
      <h2>{provider.name}</h2><p>{t('Verification')}: {t(verificationLabels[provider.verification_status])}</p>
      <Counts data={statuses.map(key => [states[key], stats[key] ?? 0])} />
      <div className="button-row">
        <Link className="button button-primary" to="?view=post">{t('Post a job')}</Link>
        <Link className="button button-outline" to="?view=jobs">{t('My jobs')}</Link>
      </div>
    </section>
  </div>;
}
