import { useTranslation } from 'react-i18next';
import { categories, educationLevels, payPeriods, providerTypes } from '../../../../shared/marketplace.mjs';
import Status from '../ui/Status.jsx';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import { employmentType, facilityName, salaryRange, verificationLabels, workMode } from '../../utils/jobs.js';
import { Counts, FormMessage } from './DashboardControls.jsx';

export const adminNav = [
  ['Provider verification', 'providers'], ['Job moderation', 'reviews'], ['User management', 'users'],
  ['Audit activity', 'activity'], ['Notifications', 'notifications'],
  ['Recruitment reports','reports'],
];

const actions = {
  organization_verified: 'Provider approved', organization_rejected: 'Provider rejected',
  account_suspended: 'Account suspended', account_restored: 'Account restored',
  job_created: 'Draft created', job_edited: 'Job edited', job_submitted: 'Job submitted for review',
  job_published: 'Job published', job_rejected: 'Job rejected', job_paused: 'Job paused', job_closed: 'Job closed', job_reopened: 'Job reopened',
  application_submitted:'Application submitted', application_updated:'Application updated', application_withdrawn:'Application withdrawn',
  offer_responded:'Offer response recorded', interview_updated:'Interview updated',
  interview_reschedule_requested:'Rescheduling requested', accommodation_requested:'Accommodation requested',
  accommodation_updated:'Accommodation updated', assistance_requested:'Assistance requested', assistance_granted:'Consent granted',
  assistance_revoked:'Consent revoked', assistance_suggested:'Job suggested', report_filed:'Report filed', report_reviewed:'Report reviewed',
};

function ReviewDetails({ job }) {
  const { t, i18n } = useTranslation();
  const rows = [
    ['Job category', job.custom_category || t(categories[job.category])],
    ['Location', job.location], ['Work mode', t(workMode(job.work_mode))], ['Employment type', t(employmentType(job.employment_type))],
    ['Education', t(educationLevels[job.education_level])], ['Years of experience (0 for none)', job.min_years_experience],
    ['Working hours', job.work_schedule], ['Vacancies', job.vacancies],
    ['Application deadline', job.application_deadline && new Date(job.application_deadline).toLocaleString(i18n.resolvedLanguage)],
    ['Training provided', job.training_available == null ? null : t(job.training_available ? 'Yes' : 'No')],
    ['Accommodation available', job.accommodation_available == null ? null : t(job.accommodation_available ? 'Yes' : 'No')],
    ['Salary range', job.salary_currency ? salaryRange(job, i18n.resolvedLanguage) + ' ' + t(payPeriods[job.salary_frequency] ?? 'Not specified') : null],
  ];
  return <details><summary>{t('Review listing details')}</summary>
    <div className="stage5-form">
      <p lang={job.content_language} dir="auto">{job.description}</p>
      {job.responsibilities && <p><strong>{t('Responsibilities')}: </strong><span lang={job.content_language} dir="auto">{job.responsibilities}</span></p>}
      {!!job.required_skills.length && <p>{t('Skills')}: {job.required_skills.join(', ')}</p>}
      {job.qualifications && <p><strong>{t('Qualifications')}: </strong><span lang={job.content_language} dir="auto">{job.qualifications}</span></p>}
      <dl className="detail-facts">
        {rows.filter(([, value]) => value != null && value !== '').map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
      </dl>
      {!!job.accessibility_features.length && <ul className="access-list">
        {job.accessibility_features.map(facility => <li key={facility.name}>{facilityName(facility.name, t)}
          <span>{t({ confirmed: 'Available', unavailable: 'Unavailable', unknown: 'Unknown' }[facility.status])}</span></li>)}
      </ul>}
    </div>
  </details>;
}

export default function AdminDashboard({ view }) {
  const { t, i18n } = useTranslation();
  const state = useDashboardData('/admin/overview');
  const action = useDashboardAction();
  const change = (path, decision) => action.run(async () => {
    await dashboardRequest(path, { method: 'POST', data: { decision } });
    state.reload();
  });
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (!state.data) return <Status kind="loading" />;
  const { stats, users, providers, reviews, activity } = state.data;
  const titles = Object.fromEntries(adminNav.map(([label, key]) => [key, label]));
  const roleNames = { seeker: 'Job seeker', employer: 'Employer', ngo: 'NGO', admin: 'Administrator' };
  return <section className="card detail-card stage5-panel">
    <h2>{t(titles[view] ?? 'Overview')}</h2>
    <FormMessage action={action} />
    {view === 'overview' && <Counts data={[
      ['Total users', stats.users], ['Total job providers', stats.providers], ['Total published jobs', stats.published],
      ['Pending provider verification', stats.verification], ['Pending job reviews', stats.reviews],
    ]} />}
    {view === 'providers' && <>
      {!providers.length && <p>{t('There are no providers to review.')}</p>}
      <ul className="stage5-list">{providers.map(provider => <li key={provider.id}>
        <div><h3>{provider.name}</h3><p>{t(providerTypes[provider.provider_type])} · {t(verificationLabels[provider.verification_status])}</p>
          {provider.city && <p>{provider.city}</p>}{provider.description && <p>{provider.description}</p>}</div>
        <div className="button-row">
          <button className="button button-primary" disabled={action.busy} onClick={() => change(`/admin/providers/${provider.id}/verification`, 'approve')}>{t('Approve provider')}</button>
          {provider.verification_status !== 'rejected' && <button className="button button-outline" disabled={action.busy}
            onClick={() => change(`/admin/providers/${provider.id}/verification`, 'reject')}>{t('Reject provider')}</button>}
        </div>
      </li>)}</ul>
    </>}
    {view === 'reviews' && <>
      {!reviews.length && <p>{t('There are no jobs awaiting review.')}</p>}
      <ul className="stage5-list">{reviews.map(job => <li key={job.id}>
        <div><h3 lang={job.content_language} dir="auto">{job.title}</h3><p>{job.provider_name}</p><ReviewDetails job={job} /></div>
        <div className="button-row">
          <button className="button button-primary" disabled={action.busy || job.verification_status !== 'verified'}
            onClick={() => change(`/admin/jobs/${job.id}/review`, 'approve')}>{t('Approve and publish')}</button>
          <button className="button button-outline" disabled={action.busy} onClick={() => change(`/admin/jobs/${job.id}/review`, 'reject')}>{t('Reject listing')}</button>
        </div>
      </li>)}</ul>
    </>}
    {view === 'users' && <ul className="stage5-list">{users.map(user => <li key={user.id}>
      <div><h3>{user.full_name || `#${user.id}`}</h3><p>{t(roleNames[user.role])} · {t({ active: 'Active', suspended: 'Suspended', closed: 'Closed' }[user.account_status])}</p></div>
      {user.role !== 'admin' && user.account_status !== 'closed' && <button className="button button-outline" disabled={action.busy}
        onClick={() => change(`/admin/users/${user.id}/status`, user.account_status === 'active' ? 'suspend' : 'restore')}>
        {t(user.account_status === 'active' ? 'Suspend account' : 'Restore account')}
      </button>}
    </li>)}</ul>}
    {view === 'activity' && <>
      {!activity.length && <p>{t('There is no audit activity yet.')}</p>}
      <ul className="stage5-list">{activity.map(event => <li key={event.id}>
        <div><strong>{t(actions[event.action] ?? 'Audit activity')}</strong> · #{event.entity_id}
          <p>{new Date(event.created_at).toLocaleString(i18n.resolvedLanguage)}</p>
        </div>
      </li>)}</ul>
    </>}
  </section>;
}
