import { ArrowLeft, CheckCircle2, CircleHelp, MapPin, MinusCircle } from 'lucide-react';
import { Link, useParams } from 'react-router';
import Status from '../components/ui/Status.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { employmentType, isDemo, salaryRange, workMode } from '../utils/jobs.js';

const accessibility = {
  confirmed: ['Available', CheckCircle2],
  unavailable: ['Unavailable', MinusCircle],
  unknown: ['Unknown', CircleHelp],
};
const verification = { verified: 'Verified', pending: 'Verification pending', rejected: 'Verification declined', unverified: 'Unverified' };

export default function JobDetailsPage() {
  const { id } = useParams();
  const { user, status } = useAuth();
  const { data: job, loading, error, retry } = useJobs(id);
  usePageTitle(job?.title || 'Job details');
  const missing = error?.status === 404;
  const invalid = error?.status === 400;
  const salary = job && salaryRange(job);

  return (
    <div className="container section">
      <Link className="card-link back-link" to="/jobs"><ArrowLeft size={17} aria-hidden="true" />Back to jobs</Link>
      {!job && <h1 className="page-heading">{invalid ? 'Invalid job link' : missing ? 'Job not found' : 'Job details'}</h1>}
      {loading && <Status kind="loading" title="Loading job details…" />}
      {error && <Status kind={invalid || missing ? 'empty' : 'error'}
        title={invalid ? 'This link has an invalid job ID.' : missing ? 'This listing is unavailable.' : 'Job details could not be loaded.'}
        onRetry={invalid || missing ? undefined : retry}>
        {invalid || missing ? 'Go back to the jobs page to find another opportunity.' : 'Please try the job service again.'}
      </Status>}
      {job && <>
        <header className="detail-header">
          <div className="badges">{isDemo(job) && <span className="badge badge-demo">Fictional demo</span>}</div>
          <h1>{job.title}</h1>
          <p>{job.organization.name}</p>
          <div className="detail-meta"><span><MapPin size={17} aria-hidden="true" />{job.location}</span>
            <span className="badge">{workMode(job.work_mode)}</span>
            <span className="badge">{employmentType(job.employment_type)}</span>
          </div>
        </header>
        <div className="detail-grid">
          <div className="detail-stack">
            <section className="card detail-card"><h2>About the role</h2><p className="job-description">{job.description}</p></section>
            <section className="card detail-card">
              <h2>Requirements</h2>
              {job.min_years_experience != null && <p>{job.min_years_experience === 0 ? 'No minimum experience listed.' : `At least ${job.min_years_experience} ${job.min_years_experience === 1 ? 'year' : 'years'} of experience.`}</p>}
              {job.required_skills?.length ? <ul className="badges">{job.required_skills.map(skill => <li className="badge" key={skill}>{skill}</li>)}</ul> : <p>Required skills were not provided.</p>}
            </section>
            <section className="card detail-card">
              <h2>Workplace accessibility</h2>
              <p>These statuses reflect the information recorded for this listing.</p>
              {job.accessibility_features?.length ? <ul className="access-list">{job.accessibility_features.map(feature => {
                const [label, Icon] = accessibility[feature.status] ?? accessibility.unknown;
                return <li key={feature.name}><span>{feature.name}</span><span className={`access-status access-${feature.status}`}><Icon size={17} aria-hidden="true" />{label}</span></li>;
              })}</ul> : <p>No workplace accessibility information was provided.</p>}
            </section>
          </div>
          <aside className="detail-stack">
            <section className="card detail-card">
              <h2>Employment details</h2>
              <dl className="detail-facts"><div><dt>Organization</dt><dd>{job.organization.name}</dd></div>
                <div><dt>Organization status</dt><dd>{verification[job.organization.verification_status] ?? 'Not provided'}</dd></div>
                <div><dt>Location</dt><dd>{job.location}</dd></div>
                <div><dt>Work mode</dt><dd>{workMode(job.work_mode)}</dd></div>
                <div><dt>Employment type</dt><dd>{employmentType(job.employment_type)}</dd></div>
                {salary && <div><dt>Salary range</dt><dd>{salary}</dd></div>}
              </dl>
            </section>
            <section className="card detail-card application-note"><h2>Applying for this role</h2>
              <p>Online applications are not available yet.{isDemo(job) && ' This fictional listing is for demonstration only.'}</p>
              {!user && status !== 'loading' && <div className="button-row"><Link className="button button-primary" to="/register">Create an account</Link><Link className="button button-outline" to="/login">Log in</Link></div>}
            </section>
          </aside>
        </div>
      </>}
    </div>
  );
}
