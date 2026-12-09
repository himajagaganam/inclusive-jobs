import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { applicationStatuses, recruitmentEvents } from '../../../../shared/recruitment.mjs';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import Status from '../ui/Status.jsx';
import { FormMessage } from './DashboardControls.jsx';
import { formatDate } from './RecruitmentControls.jsx';

export default function Notifications({ role }) {
  const { t,i18n } = useTranslation();
  const state = useDashboardData('/notifications');
  const action = useDashboardAction();
  const mark = id => action.run(async()=>{
    await dashboardRequest(id?`/notifications/${id}/read`:'/notifications/read-all',{ method:id?'PATCH':'POST' });
    state.reload();
  });
  if (state.error) return <Status kind="error" title={t(state.error)} onRetry={state.reload} />;
  if (!state.data) return <Status kind="loading" />;
  return <section className="card detail-card stage5-panel">
    <h2>{t('Notifications')}</h2>
    <p role="status">{t('Unread notifications: {{count}}',{count:state.data.unread})}</p>
    {state.data.unread>0 && <button className="button button-outline" type="button" disabled={action.busy} onClick={()=>mark(null)}>
      {t('Mark all as read')}</button>}
    <FormMessage action={action} />
    {!state.data.notifications.length && <p>{t('You have no notifications yet.')}</p>}
    <ul className="stage5-list">{state.data.notifications.map(item=><li key={item.id}>
      <div><p>{t(recruitmentEvents[item.event_type] ?? item.message)}</p>
        {item.event_params.status && <span className="badge">{t(applicationStatuses[item.event_params.status])}</span>}
        {!item.read_at && <span className="badge">{t('Unread')}</span>}
        <p><time dateTime={item.created_at}>{formatDate(item.created_at,i18n.resolvedLanguage)}</time></p>
      </div>
      <div className="button-row">
        {item.event_params.applicationId && ['seeker','employer','ngo'].includes(role) &&
          <Link className="button button-outline" to={`?view=application&id=${item.event_params.applicationId}`}>{t('View application')}</Link>}
        {item.event_params.jobId && <Link className="button button-outline" to="?view=assistance">{t('Suggested jobs')}</Link>}
        {!item.read_at && <button className="button button-outline" type="button" disabled={action.busy} onClick={()=>mark(item.id)}>{t('Mark as read')}</button>}
      </div>
    </li>)}</ul>
  </section>;
}
