import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { categories, educationLevels } from '../../../../shared/marketplace.mjs';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { useJobs } from '../../hooks/useJobs.js';
import { dashboardRequest } from '../../services/dashboard.js';
import JobCard from '../jobs/JobCard.jsx';
import Status from '../ui/Status.jsx';
import { Choice, Field, FormMessage, states } from './DashboardControls.jsx';


function Profile({ value }) {
  const { t } = useTranslation();
  const action = useDashboardAction();
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(form);
    data.preferred_categories = form.getAll('preferred_categories');
    for (const key of ['skills', 'vocational_skills', 'artistic_talents', 'preferred_locations', 'matching_facilities']) {
      data[key] = data[key].split(/[,،]/u).map(item => item.trim()).filter(Boolean);
    }
    data.experience_years = data.experience_years === '' ? null : Number(data.experience_years);
    action.run(() => dashboardRequest('/seeker/profile', { method: 'PUT', data }));
  }
  const field = (label, name, options = {}) => <Field label={label} key={name}>
    {id => options.multiline
      ? <textarea id={id} name={name} defaultValue={value[name] ?? ''} rows={3} maxLength={1200} />
      : <input id={id} name={name} defaultValue={options.list ? (value[name] ?? []).join(', ') : value[name] ?? ''} required={options.required} maxLength={options.max ?? 1400} />}
  </Field>;
  return <section className="card detail-card stage5-panel">
    <h2>{t('Profile')}</h2>
    <Link className="button button-outline" to="?view=whatsapp">{t('WhatsApp notifications')}</Link>
    <p>{t('Your accessibility needs stay private. You do not need to enter a diagnosis, certificate, or resume.')}</p>
    <form onSubmit={submit} className="stage5-form">
      <fieldset><legend>{t('Your account')}</legend>
        <div className="stage5-grid">
          {field('Full name', 'full_name', { required: true, max: 120 })}
          {field('City', 'city', { max: 100 })}
          {field('Private contact (optional)', 'contact', { max: 160 })}
          <Choice label="Education" name="education_level" entries={educationLevels} value={value.education_level ?? 'unspecified'} />
        </div>
        <Field label="Years of experience (optional)">{id=><input id={id} name="experience_years" type="number"
          min="0" max="80" defaultValue={value.experience_years ?? ''}/>}</Field>
        {field('Previous experience (optional)', 'experience', { multiline: true })}
      </fieldset>
      <fieldset><legend>{t('Skills and interests')}</legend>
        <p>{t('Separate list items with commas.')}</p>
        <div className="stage5-grid">
          {field('Formal and informal skills', 'skills', { list: true })}
          {field('Vocational skills', 'vocational_skills', { list: true })}
          {field('Artistic talents', 'artistic_talents', { list: true })}
        </div>
        {field('Work interests', 'interests', { multiline: true })}
      </fieldset>
      <fieldset><legend>{t('Employment preferences')}</legend>
        <fieldset><legend>{t('Preferred job categories')}</legend>
          <div className="stage5-grid">
            {Object.entries(categories).map(([key, label]) => <label className="check-field" key={key}>
              <input type="checkbox" name="preferred_categories" value={key} defaultChecked={value.preferred_categories?.includes(key)} />
              {t(label)}
            </label>)}
          </div>
        </fieldset>
        <div className="stage5-grid">
          {field('Preferred locations', 'preferred_locations', { list: true })}
          {field('Preferred employment type', 'employment_preferences')}
          {field('Preferred working hours', 'work_schedule')}
          <Choice label="Preferred work mode" name="preferred_work_mode" entries={{on_site:'On-site',hybrid:'Hybrid',remote:'Remote'}} value={value.preferred_work_mode ?? ''} optional />
        </div>
      </fieldset>
      <fieldset><legend>{t('Accessibility preferences')}</legend>
        <p>{t('Enter workplace facilities to use privately in matching. Separate them with commas.')}</p>
        {field('Facilities for matching (optional)', 'matching_facilities', {list:true})}
        {field('Private accessibility needs (optional)', 'accessibility_needs', { multiline: true })}
      </fieldset>
      <FormMessage action={action} />
      <button className="button button-primary" disabled={action.busy}>{t('Save profile')}</button>
    </form>
  </section>;
}

export function SavedJobs() {
  const { t } = useTranslation();
  const state = useDashboardData('/seeker/saved-jobs');
  const action = useDashboardAction();
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (state.loading) return <Status kind="loading" />;
  const jobs = state.data?.jobs ?? [];
  return <section className="card detail-card stage5-panel">
    <h2>{t('Saved jobs')}</h2>
    <FormMessage action={action} />
    {!jobs.length && <p>{t('You have no saved jobs yet.')}</p>}
    <ul className="stage5-list">
      {jobs.map(job => <li key={job.id}>
        <div><h3>{job.title || t('Saved job')}</h3><span className="badge">{t(states[job.availability])}</span></div>
        <div className="button-row">
          {job.availability === 'open' && <Link className="button button-outline" to={`/jobs/${job.id}`}>{t('View Details')}</Link>}
          <button className="button button-outline" disabled={action.busy} onClick={() => action.run(async () => {
            await dashboardRequest(`/seeker/saved-jobs/${job.id}`, { method: 'DELETE' });
            state.reload();
          }, 'Saved job removed.')}>{t('Remove saved job')}</button>
        </div>
      </li>)}
    </ul>
  </section>;
}

export function SaveJobButton({ job }) {
  const { user } = useAuth();
  return user?.role === 'seeker' ? <SaveControl jobId={job.id} open={job.availability === 'open'} /> : null;
}

function SaveControl({ jobId, open }) {
  const { t } = useTranslation();
  const state = useDashboardData('/seeker/saved-jobs');
  const action = useDashboardAction();
  if (state.loading) return null;
  if (state.error) return <p className="form-error" role="alert">{t(state.error)}</p>;
  const saved = state.data?.jobs.some(job => job.id === jobId);
  if (!open && !saved) return null;
  return <div>
    <button className="button button-outline" disabled={action.busy} onClick={() => action.run(async () => {
      await dashboardRequest(`/seeker/saved-jobs/${jobId}`, { method: saved ? 'DELETE' : 'PUT' });
      state.reload();
    }, saved ? 'Saved job removed.' : 'Job saved.')}>{t(saved ? 'Remove saved job' : 'Save job')}</button>
    <FormMessage action={action} />
  </div>;
}

export default function SeekerDashboard({ view }) {
  const { t } = useTranslation();
  const profile = useDashboardData(view === 'profile' ? '/seeker/profile' : null);
  const jobs = useJobs(undefined, view === 'overview');
  if (view === 'saved') return <SavedJobs />;
  if (view === 'profile') {
    if (profile.error) return <Status kind="error" title={t(profile.error)} onRetry={profile.reload} />;
    if (!profile.data) return <Status kind="loading" />;
    return <Profile value={profile.data.profile} />;
  }
  const openJobs = jobs.data?.filter(job => job.availability === 'open').slice(0, 4) ?? [];
  return <div className="stage5-form">
    <div className="card detail-card stage5-panel">
      <h2>{t('Discover jobs')}</h2>
      <p>{t('Explore jobs, update your profile, or save a listing for later.')}</p>
      <div className="button-row"><Link className="button button-primary" to="/seeker/resume-builder">{t('Résumé builder')}</Link><Link className="button button-outline" to="/jobs">{t('Find jobs')}</Link>
        <Link className="button button-outline" to="?view=profile">{t('Skills and interests')}</Link>
        <Link className="button button-outline" to="?view=recommendations">{t('Recommended for you')}</Link>
        <Link className="button button-outline" to="?view=saved">{t('Saved jobs')}</Link></div>
    </div>
    <section aria-labelledby="recent-jobs">
      <h2 id="recent-jobs">{t('Recently published jobs')}</h2>
      {jobs.loading && <Status kind="loading" />}
      {jobs.error && <Status kind="error" title={t('Jobs could not be loaded.')} onRetry={jobs.retry} />}
      {!jobs.loading && !jobs.error && !openJobs.length && <Status title={t('No open jobs yet.')} />}
      <div className="job-grid stage5-recent">{openJobs.map(job => <JobCard key={job.id} job={job} />)}</div>
    </section>
  </div>;
}
