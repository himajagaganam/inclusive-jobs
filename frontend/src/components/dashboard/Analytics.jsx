import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { categories } from '../../../../shared/marketplace.mjs';
import { applicationStatuses } from '../../../../shared/recruitment.mjs';
import { employmentType } from '../../utils/jobs.js';
import { useDashboardData } from '../../hooks/useDashboardData.js';
import Status from '../ui/Status.jsx';
import { Field } from './DashboardControls.jsx';

const metrics = {
  seeker: {applications:'Applications submitted', interviews:'Scheduled interviews', saved:'Saved jobs', recommended:'Available recommendations'},
  employer: {jobs:'Jobs posted', published:'Published jobs', drafts:'Draft jobs', pending:'Pending jobs', closed:'Closed jobs',
    paused:'Paused jobs', vacancies:'Available vacancies', applications:'Applications received', shortlisted:'Shortlisted', interviews:'Scheduled interviews', accepted:'Accepted offers'},
  ngo: {relationships:'Active assistance relationships', suggestions:'Job suggestions sent', assistance_events:'Assistance activity',
    assisted_applications:'Consented assisted applications', assisted_acceptances:'Consented accepted offers'},
  admin: {verified:'Verified providers', pending_providers:'Providers awaiting verification', published:'Published jobs', pending:'Pending jobs',
    vacancies:'Available vacancies', applications:'Applications received', accepted:'Accepted offers', reports:'Moderation reports', demo_jobs:'Fictional listings'},
};
const roleNames = {seeker:'Job seeker', employer:'Employer', ngo:'NGO', admin:'Administrator'};

export default function Analytics({ role }) {
  const { t, i18n } = useTranslation();
  const [params,setParams] = useSearchParams();
  const job = role==='employer' ? params.get('job') : null;
  const providerJobs = useDashboardData(role==='employer' ? '/employer/jobs' : null);
  const result = useDashboardData('/' + role + '/analytics' + (job ? '?job=' + encodeURIComponent(job) : ''));
  const data = result.data;
  const format = value => new Intl.NumberFormat(i18n.resolvedLanguage).format(value);
  function distribution(title, rows, label = item=>item) {
    if (!rows?.length) return <section key={title}><h3>{t(title)}</h3><p>{t('No data to display.')}</p></section>;
    const maximum = Math.max(1, ...rows.map(row=>row.count));
    return <section key={title}><h3>{t(title)}</h3>
      <ul className="stage5-list">{rows.map(row=><li key={row.label} className="analytics-bar">
        <span dir="auto">{label(row.label)}</span><strong>{format(row.count)}</strong>
        <meter aria-hidden="true" value={row.count} max={maximum} />
      </li>)}</ul>
    </section>;
  }
  return <section className="stage5-form">
    <h2>{t('Analytics')}</h2>
    {role==='admin' && <p>{t('Marked fictional listings are counted separately. Linked demo providers are excluded from adoption counts. Small location and monthly groups are hidden.')}</p>}
    {role==='employer' && <Field label="Filter by job">{id=><select id={id} value={job ?? ''} onChange={event=>{
      const next = {view:'analytics'};
      if(event.target.value) next.job=event.target.value;
      setParams(next);
    }}><option value="">{t('All jobs')}</option>
      {providerJobs.data?.jobs?.map(job=><option key={job.id} value={job.id}>{job.title}</option>)}
    </select>}</Field>}
    {result.loading && <Status kind="loading" />}
    {result.error && <Status kind="error" title={t(result.error)} onRetry={result.reload}/>}
    {data && <>
      <dl className="stage5-counts">{Object.entries(metrics[role]).map(([key,label])=>
        <div key={key} className="card"><dt>{t(label)}</dt><dd>{format(data[key])}</dd></div>)}</dl>
      {role==='employer' && <p>{t('Offer acceptance: {{rate}}', {
        rate:data.acceptance_rate == null ? t('Not applicable') : new Intl.NumberFormat(i18n.resolvedLanguage,{style:'percent'}).format(data.acceptance_rate/100),
      })} {t('Accepted offers divided by open, accepted and declined offers.')}</p>}
      {data.statuses && distribution('Applications by status',Object.entries(applicationStatuses).map(([label])=>({label,count:data.statuses[label]??0})), label=>t(applicationStatuses[label]))}
      {role==='admin' && [
        distribution('Users by role',data.roles,label=>t(roleNames[label])),
        distribution('Jobs by category',data.categories,label=>t(categories[label] ?? label)),
        distribution('Jobs by location',data.locations),
        distribution('Employment types',data.employment_types,label=>t(employmentType(label))),
        distribution('Publication activity by month',data.activity?.slice().sort((a,b)=>a.label.localeCompare(b.label))),
      ]}
    </>}
  </section>;
}
