import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import DashboardShell from '../components/dashboard/DashboardShell.jsx';
import AdminDashboard, { adminNav } from '../components/dashboard/AdminDashboard.jsx';
import ProviderDashboard, { providerNav } from '../components/dashboard/ProviderDashboard.jsx';
import SeekerDashboard, { seekerNav } from '../components/dashboard/SeekerDashboard.jsx';
import RecruitmentDashboard from '../components/dashboard/RecruitmentDashboard.jsx';
import RecruitmentReports from '../components/dashboard/RecruitmentReports.jsx';
import AssistanceDashboard from '../components/dashboard/AssistanceDashboard.jsx';
import Notifications from '../components/dashboard/Notifications.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

const Recommendations = lazy(() => import('../components/dashboard/Recommendations.jsx'));
const Analytics = lazy(() => import('../components/dashboard/Analytics.jsx'));

export const roleLabels = { seeker: 'Job seeker', employer: 'Employer', ngo: 'NGO', admin: 'Administrator' };

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const isProvider = user.role === 'employer' || user.role === 'ngo';
  const roleNav = user.role === 'ngo' ? [...providerNav,['NGO assistance','assistance']]
    : isProvider ? providerNav : user.role === 'seeker' ? seekerNav : adminNav;
  const nav = [...roleNav, ['Analytics','analytics']];
  if (user.role === 'seeker') nav.push(['Recommended for you','recommendations']);
  const selection = params.get('view');
  const view = nav.some(([, key]) => key === selection) || (isProvider && selection === 'edit')
    || (user.role !== 'admin' && selection === 'application') ? selection : 'overview';
  const title = t(`${roleLabels[user.role]} dashboard`);
  usePageTitle(title);

  let content;
  if (view === 'analytics') content = <Analytics role={user.role} />;
  else if (view === 'recommendations') content = <Recommendations />;
  else if (view === 'notifications') content = <Notifications role={user.role} />;
  else if (['recruitment','applications','application'].includes(view)) content = <RecruitmentDashboard key={view} provider={isProvider}
    id={view==='application'?params.get('id'):null} job={params.get('job')} />;
  else if (view === 'assistance') content = <AssistanceDashboard ngo={user.role==='ngo'} />;
  else if (view === 'reports') content = <RecruitmentReports />;
  else if (isProvider) content = <ProviderDashboard key={view} role={user.role} view={view} id={params.get('id')}
    navigate={key => setParams({ view: key })} />;
  else if (user.role === 'seeker') content = <SeekerDashboard key={view} view={view} />;
  else content = <AdminDashboard key={view} view={view} />;

  return <DashboardShell user={user} title={title} view={view} items={nav}>{content}</DashboardShell>;
}
