import { useTranslation } from 'react-i18next';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import Status from '../ui/Status.jsx';
import { FormMessage } from './DashboardControls.jsx';
import { formatDate, reportReasons } from './RecruitmentControls.jsx';

const states = { open:'Open report', resolved:'Resolved', dismissed:'Dismissed' };

export default function RecruitmentReports() {
  const { t,i18n } = useTranslation();
  const state = useDashboardData('/admin/recruitment-reports');
  const action = useDashboardAction();
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (state.loading) return <Status kind="loading" />;
  const reports = state.data?.reports ?? [];
  return <section className="card detail-card stage5-panel">
    <h2>{t('Recruitment reports')}</h2>
    <FormMessage action={action} />
    {!reports.length && <p>{t('No recruitment reports yet.')}</p>}
    <ul className="stage5-list">{reports.map(report=><li key={report.id}>
      <div><h3>{t(reportReasons[report.reason])}</h3><p>{t('Application reference')}: #{report.application_id}</p>
        <p>{t(states[report.status])} · {formatDate(report.created_at,i18n.resolvedLanguage)}</p></div>
      {report.status==='open' && <div className="button-row">
        {Object.entries({resolved:'Resolve report',dismissed:'Dismiss report'}).map(([status,label])=>
          <button className="button button-outline" key={status} type="button" disabled={action.busy}
            onClick={()=>action.run(async()=>{
              await dashboardRequest(`/admin/recruitment-reports/${report.id}`,{method:'PATCH',data:{status}}); state.reload();
            })}>{t(label)}</button>)}
      </div>}
    </li>)}</ul>
  </section>;
}
