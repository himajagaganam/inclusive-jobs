import { useTranslation } from 'react-i18next';
import { lazy } from 'react';
import { Link, Route, Routes } from 'react-router';
import AuthRoute, { dashboardPath } from './components/AuthRoute.jsx';
import SiteLayout from './components/layout/SiteLayout.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import usePageTitle from './hooks/usePageTitle.js';
import JobsPage from './pages/JobsPage.jsx';
import LandingPage from './pages/LandingPage.jsx';

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const InformationPage = lazy(() => import('./pages/InformationPage.jsx'));
const JobDetailsPage = lazy(() => import('./pages/JobDetailsPage.jsx'));
const ApplicationPage = lazy(() => import('./pages/ApplicationPage.jsx'));
const AccessibilityPage = lazy(() => import('./pages/AccessibilityPage.jsx'));
const WhatsAppPage = lazy(() => import('./pages/WhatsAppPage.jsx'));
const ResumeBuilderPage = lazy(() => import('./pages/ResumeBuilderPage.jsx'));
const roles = ['seeker', 'employer', 'ngo', 'admin'];

function MissingPage({ unauthorized = false }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const title = t(unauthorized ? 'Access denied' : 'Page not found');
  usePageTitle(title);
  return (
    <div className="container section">
      <div className="prose-panel">
        <h1>{title}</h1>
        <p>{unauthorized ? t("Your account does not have permission to view this page.") : t("The address may be incorrect, or the page may have moved.")}</p>
        <div className="button-row">
          <Link className="button button-primary" to={unauthorized ? (user ? dashboardPath(user.role) : '/login') : '/'}>
            {unauthorized ? (user ? t("Go to your dashboard") : t("Log in")) : t("Return home")}
          </Link>
          <Link className="button button-outline" to="/jobs">{t("Find jobs")}</Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="/whatsapp" element={<WhatsAppPage />} />
          <Route path="/accessibility" element={<AccessibilityPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />
          <Route path="/seeker/resume-builder" element={<AuthRoute role="seeker"><ResumeBuilderPage /></AuthRoute>} />
          <Route path="/jobs/:id/apply" element={<AuthRoute role="seeker"><ApplicationPage /></AuthRoute>} />
          {['about', 'employers', 'ngos', 'contact', 'privacy'].map(page => (
            <Route key={page} path={`/${page}`} element={<InformationPage page={page} />} />
          ))}
          <Route path="/login" element={<AuthRoute guestOnly><AuthPage key="login" /></AuthRoute>} />
          <Route path="/register" element={<AuthRoute guestOnly><AuthPage key="register" isRegistration /></AuthRoute>} />
          <Route path="/unauthorized" element={<MissingPage unauthorized />} />
          {roles.map(role => (
            <Route key={role} path={dashboardPath(role)} element={<AuthRoute role={role}><DashboardPage /></AuthRoute>} />
          ))}
          <Route path="*" element={<MissingPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
