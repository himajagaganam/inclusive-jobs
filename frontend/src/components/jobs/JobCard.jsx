import { ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { confirmedFeatures, employmentType, isDemo, salaryRange, workMode } from '../../utils/jobs.js';

export default function JobCard({ job }) {
  const features = confirmedFeatures(job);
  const salary = salaryRange(job);
  return (
    <article className="card job-card">
      <div className="job-card-top">
        <div className="job-icon"><BriefcaseBusiness size={20} aria-hidden="true" /></div>
        {isDemo(job) && <span className="badge badge-demo">Fictional demo</span>}
      </div>
      <div>
        <h3><Link to={`/jobs/${job.id}`}>{job.title}</Link></h3>
        <p className="muted">{job.organization.name.replace(/ \(Fictional Demo\)$/i, '')}</p>
      </div>
      <p className="job-location"><MapPin size={16} aria-hidden="true" />{job.location}</p>
      <div className="badges">
        {job.work_mode && <span className="badge">{workMode(job.work_mode)}</span>}
        {job.employment_type && <span className="badge">{employmentType(job.employment_type)}</span>}
      </div>
      {!!job.required_skills?.length && <p className="job-skills"><strong>Skills</strong> {job.required_skills.join(', ')}</p>}
      {salary && <p className="job-skills"><strong>Salary</strong> {salary}</p>}
      <p className="job-access">{features.length ? features.map(feature => feature.name).join(' · ') : 'No confirmed accessibility features listed'}</p>
      <Link className="card-link" to={`/jobs/${job.id}`} aria-label={`View details for ${job.title}`}>
        View Details <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}
