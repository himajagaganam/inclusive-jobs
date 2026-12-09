import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import JobCard from '../jobs/JobCard.jsx';
import Status from '../ui/Status.jsx';
import { useDashboardData, useDashboardAction } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import { FormMessage } from './DashboardControls.jsx';
import RecommendationFactors from './RecommendationFactors.jsx';

const pageSize = 12;

export default function Recommendations() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const rawOffset = Number(params.get('offset') ?? 0);
  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 && rawOffset <= 9996 ? rawOffset : 0;
  const state = useDashboardData('/seeker/recommendations?limit=' + pageSize + '&offset=' + offset);
  const saved = useDashboardData('/seeker/saved-jobs');
  const action = useDashboardAction();
  function page(offset) { setParams({view:'recommendations', offset}); }
  return <section className="stage5-form">
    <h2>{t('Recommended for you')}</h2>
    <p>{t('Compatibility combines the available profile and job factors. It does not predict hiring or determine eligibility.')}</p>
    <div className="button-row">
      <Link to="/jobs" className="button button-outline">{t('Browse all jobs')}</Link>
      <Link to="?view=profile" className="button button-outline">{t('Edit your profile')}</Link>
    </div>
    {state.loading && <Status kind="loading" />}
    {state.error && <Status kind="error" title={t(state.error)} onRetry={state.reload} />}
    {saved.error && <Status kind="error" title={t(saved.error)} onRetry={saved.reload} />}
    <FormMessage action={action} />
    {state.data && !state.data.items.length && <Status title={t('No open jobs yet.')} />}
    {state.data?.items.some(item => item.score === null) && <p>{t('Jobs without a compatibility score are shown by newest publication date.')}</p>}
    <div className="job-grid">{state.data?.items.map(item => {
      const job = item.job;
      const isSaved = saved.data?.jobs.some(entry => entry.id === job.id);
      return <JobCard key={job.id} job={job}>
        <RecommendationFactors item={item} />
        <button type="button" className="button button-outline" disabled={!saved.data || action.busy}
          onClick={() => action.run(async () => {
            await dashboardRequest('/seeker/saved-jobs/' + job.id, {method:isSaved ? 'DELETE' : 'PUT'});
            saved.reload();
          }, isSaved ? 'Saved job removed.' : 'Job saved.')}>
          {t(isSaved ? 'Remove saved job' : 'Save job')}
        </button>
      </JobCard>;
    })}</div>
    <div className="button-row">
      {offset > 0 && <button type="button" className="button button-outline" onClick={()=>page(Math.max(0,offset-pageSize))}>{t('Previous results')}</button>}
      {state.data?.total > offset + pageSize && offset + pageSize <= 9996 && <button type="button" className="button button-outline" onClick={()=>page(offset+pageSize)}>{t('More results')}</button>}
    </div>
  </section>;
}
