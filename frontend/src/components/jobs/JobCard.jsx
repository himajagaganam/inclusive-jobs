import { ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { confirmedFeatures, facilityName, employmentType, isDemo, salaryRange, workMode } from '../../utils/jobs.js';
import { availabilityLabels, categories, payPeriods } from '../../../../shared/marketplace.mjs';

export default function JobCard({ job, children }) {
  const { t, i18n } = useTranslation();
  const features = confirmedFeatures(job);
  const salary = salaryRange(job, i18n.resolvedLanguage);
  return (
    <article className="card job-card">
      <div className="job-card-top">
        <div className="job-icon"><BriefcaseBusiness size={20} aria-hidden="true" /></div>
        {isDemo(job) && <span className="badge badge-demo">{t("Fictional demo")}</span>}
      </div>
      <div>
        <h3><Link to={`/jobs/${job.id}`} lang={job.content_language}>{job.title}</Link></h3>
        <p className="muted">{job.organization.name.replace(/ \(Fictional Demo\)$/i, '')}</p>
      </div>
      <p className="job-location"><MapPin size={16} aria-hidden="true" />{job.location === 'Remote' ? t('Remote') : job.location}</p>
      <div className="badges">
        {job.work_mode && <span className="badge">{t(workMode(job.work_mode))}</span>}
        {job.employment_type && <span className="badge">{t(employmentType(job.employment_type))}</span>}
        {job.category && <span className="badge">{t(categories[job.category])}</span>}
      </div>
      {!!job.required_skills?.length && <p className="job-skills"><strong>{t("Skills")}</strong> {job.required_skills.join(', ')}</p>}
      {salary && <p className="job-skills"><strong>{t("Salary")}</strong> {salary} {job.salary_frequency && t(payPeriods[job.salary_frequency])}</p>}
      {job.availability && <p className="job-skills"><strong>{t(availabilityLabels[job.availability])}</strong>
        {job.availability === 'open' && job.vacancies != null && t('Vacancies: {{count}}', { count: new Intl.NumberFormat(i18n.resolvedLanguage).format(job.vacancies) })}</p>}
      <p className="job-access">{features.length ? features.map(feature => facilityName(feature.name, t)).join(' · ') : t("No confirmed accessibility features listed")}</p>
      <Link className="card-link" to={`/jobs/${job.id}`} aria-label={t("View details for {{title}}", { title: job.title })}>{t("View Details")} <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
      {children}
    </article>
  );
}
