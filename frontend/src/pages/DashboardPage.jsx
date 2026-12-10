import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import DashboardShell from '../components/dashboard/DashboardShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

import { adminNav, providerNav, seekerNav } from '../components/dashboard/navigation.js';

const AdminDashboard = lazy(() => import('../components/dashboard/AdminDashboard.jsx'));
const ProviderDashboard = lazy(() => import('../components/dashboard/ProviderDashboard.jsx'));
const SeekerDashboard = lazy(() => import('../components/dashboard/SeekerDashboard.jsx'));
const RecruitmentDashboard = lazy(() => import('../components/dashboard/RecruitmentDashboard.jsx'));
const RecruitmentReports = lazy(() => import('../components/dashboard/RecruitmentReports.jsx'));
const AssistanceDashboard = lazy(() => import('../components/dashboard/AssistanceDashboard.jsx'));
const Notifications = lazy(() => import('../components/dashboard/Notifications.jsx'));
const Recommendations = lazy(() => import('../components/dashboard/Recommendations.jsx'));
const Analytics = lazy(() => import('../components/dashboard/Analytics.jsx'));
const WhatsAppSettings = lazy(() => import('../components/dashboard/WhatsAppSettings.jsx'));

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
  if (view === 'whatsapp') content = <WhatsAppSettings />;
  else if (view === 'analytics') content = <Analytics role={user.role} />;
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
