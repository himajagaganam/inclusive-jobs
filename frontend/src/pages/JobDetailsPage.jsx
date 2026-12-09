import { ArrowLeft, CheckCircle2, CircleHelp, MapPin, MinusCircle } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import Status from '../components/ui/Status.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { employmentType, facilityName, isDemo, salaryRange, verificationLabels, workMode } from '../utils/jobs.js';
import { availabilityLabels, categories, educationLevels, payPeriods, providerTypes } from '../../../shared/marketplace.mjs';
import { describeJobTranslation } from '../services/jobTranslation.js';
import { ReadJobAloud } from '../components/jobs/VoiceControls.jsx';
import { SaveJobButton } from '../components/dashboard/SeekerDashboard.jsx';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

const accessibility = {
  confirmed: ['Available', CheckCircle2],
  unavailable: ['Unavailable', MinusCircle],
  unknown: ['Unknown', CircleHelp],
};


export default function JobDetailsPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { user, status } = useAuth();
  const { data: job, loading, error, retry } = useJobs(id);
  usePageTitle(job?.title || t('Job details'));
  const missing = error?.status === 404;
  const invalid = error?.status === 400;
  const salary = job && salaryRange(job, i18n.resolvedLanguage);
  const content = job && describeJobTranslation(job, i18n.resolvedLanguage);
  const deadline = job?.application_deadline && new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(job.application_deadline));
  const { preferences } = useAccessibility();

  return (
    <div className="container section">
      <Link className="card-link back-link" to="/jobs"><ArrowLeft size={17} aria-hidden="true" />{t("Back to jobs")}</Link>
      {!job && <h1 className="page-heading">{invalid ? t("Invalid job link") : missing ? t("Job not found") : t("Job details")}</h1>}
      {loading && <Status kind="loading" title={t("Loading job details…")} />}
      {error && <Status kind={invalid || missing ? 'empty' : 'error'}
        title={invalid ? t("This link has an invalid job ID.") : missing ? t("This listing is unavailable.") : t("Job details could not be loaded.")}
        onRetry={invalid || missing ? undefined : retry}>
        {invalid || missing ? t("Go back to the jobs page to find another opportunity.") : t("Please try the job service again.")}
      </Status>}
      {job && <>
        <header className="detail-header">
          <div className="badges">{isDemo(job) && <span className="badge badge-demo">{t("Fictional demo")}</span>}</div>
          <h1 lang={content.sourceLanguage} dir="auto">{job.title}</h1>
          <p>{job.organization.name}</p>
          <div className="detail-meta"><span><MapPin size={17} aria-hidden="true" />{job.location === 'Remote' ? t('Remote') : job.location}</span>
            <span className="badge">{t(workMode(job.work_mode))}</span>
            <span className="badge">{t(employmentType(job.employment_type))}</span>
            <span className="badge">{t(availabilityLabels[job.availability])}</span>
            {job.vacancies != null && <span className="badge">{t('Vacancies: {{count}}', { count: job.vacancies })}</span>}
          </div>
        </header>
        <div className="detail-grid">
          <div className="detail-stack">
            <section className="card detail-card">
              <h2>{t("About the role")}</h2>
              {preferences.easyRead && <p>{t('Check what the job involves. Then check the work location and available support.')}</p>}
              {job.content_language && <p className="job-content-note">{t('Listing language: {{language}}', { language: new Intl.DisplayNames([i18n.resolvedLanguage], { type: 'language' }).of(content.sourceLanguage) })}</p>}
              {content.status === 'unavailable' && <p className="job-content-note">{t('Original listing text. A translation is not available.')}</p>}
              <p className="job-description" lang={content.sourceLanguage} dir="auto">{content.fields.description}</p>
              {content.fields.responsibilities && content.fields.responsibilities !== content.fields.description && <>
                <h3>{t("Responsibilities")}</h3><p lang={content.sourceLanguage} dir="auto">{content.fields.responsibilities}</p>
              </>}
              <ReadJobAloud text={content.fields.description} language={content.sourceLanguage} />
            </section>
            <section className="card detail-card">
              <h2>{t("Requirements")}</h2>
              <p>{t(educationLevels[job.education_level])}</p>
              {content.fields.qualifications && <p lang={content.sourceLanguage} dir="auto">{content.fields.qualifications}</p>}
              {job.min_years_experience != null && <p>{job.min_years_experience === 0 ? t("No minimum experience listed.") : t('Minimum years of experience: {{value}}', { value: job.min_years_experience })}</p>}
              {job.required_skills?.length ? <ul className="badges">{job.required_skills.map(skill => <li className="badge" key={skill}>{skill}</li>)}</ul> : <p>{t("Required skills were not provided.")}</p>}
            </section>
            <section className="card detail-card">
              <h2>{t("Workplace accessibility")}</h2>
              <p>{t("These statuses reflect the information recorded for this listing.")}</p>
              {job.accessibility_features?.length ? <ul className="access-list">{job.accessibility_features.map(feature => {
                const [label, Icon] = accessibility[feature.status] ?? accessibility.unknown;
                return <li key={facilityName(feature.name, t)}><span>{facilityName(feature.name, t)}</span><span className={`access-status access-${feature.status}`}><Icon size={17} aria-hidden="true" />{t(label)}</span></li>;
              })}</ul> : <p>{t("No workplace accessibility information was provided.")}</p>}
            </section>
          </div>
          <aside className="detail-stack">
            <section className="card detail-card">
              <h2>{t("Employment details")}</h2>
              <dl className="detail-facts"><div><dt>{t("Organization")}</dt><dd>{job.organization.name}</dd></div>
                <div><dt>{t("Organization status")}</dt><dd>{t(verificationLabels[job.organization.verification_status] ?? 'Not specified')}</dd></div>
                <div><dt>{t("Job provider type")}</dt><dd>{t(providerTypes[job.organization.provider_type])}</dd></div>
                <div><dt>{t("Job category")}</dt><dd>{job.custom_category || t(categories[job.category])}</dd></div>
                <div><dt>{t("Location")}</dt><dd>{job.location === 'Remote' ? t('Remote') : job.location}</dd></div>
                <div><dt>{t("Work mode")}</dt><dd>{t(workMode(job.work_mode))}</dd></div>
                <div><dt>{t("Employment type")}</dt><dd>{t(employmentType(job.employment_type))}</dd></div>
                {job.work_schedule && <div><dt>{t("Work schedule")}</dt><dd lang={content.sourceLanguage} dir="auto">{job.work_schedule}</dd></div>}
                {job.training_available != null && <div><dt>{t("Training")}</dt><dd>{job.training_available ? t("Available") : t("Unavailable")}</dd></div>}
                {job.accommodation_available != null && <div><dt>{t('Accommodation available')}</dt><dd>{t(job.accommodation_available ? 'Yes' : 'No')}</dd></div>}
                {deadline && <div><dt>{t("Application deadline")}</dt><dd>{deadline}</dd></div>}
                {salary && <div><dt>{t("Salary range")}</dt><dd>{salary} {job.salary_frequency && t(payPeriods[job.salary_frequency])}</dd></div>}
              </dl>
            </section>
            <section className="card detail-card application-note"><h2>{t("Applying for this role")}</h2>
              {isDemo(job) ? <p>{t('This fictional listing is for demonstration only.')}</p>
                : job.availability === 'open' ? <p>{t('Review your information before sharing it with the job provider.')}</p>
                : <p>{t('This job is not accepting applications.')}</p>}
              {!isDemo(job) && job.availability==='open' && user?.role==='seeker' &&
                <Link className="button button-primary" to={`/jobs/${job.id}/apply`}>{t('Apply for job')}</Link>}
              <SaveJobButton job={job} />
              {!user && status !== 'loading' && <div className="button-row"><Link className="button button-primary" to="/register">{t("Create an account")}</Link><Link className="button button-outline" to="/login">{t("Log in")}</Link></div>}
            </section>
          </aside>
        </div>
      </>}
    </div>
  );
}
