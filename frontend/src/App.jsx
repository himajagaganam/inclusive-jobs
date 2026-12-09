import { Link, Route, Routes } from 'react-router';
import AuthRoute, { dashboardPath } from './components/AuthRoute.jsx';
import SiteLayout from './components/layout/SiteLayout.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import usePageTitle from './hooks/usePageTitle.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage, { roleLabels } from './pages/DashboardPage.jsx';
import InformationPage from './pages/InformationPage.jsx';
import JobDetailsPage from './pages/JobDetailsPage.jsx';
import JobsPage from './pages/JobsPage.jsx';
import LandingPage from './pages/LandingPage.jsx';

function MissingPage({ unauthorized = false }) {
  const { user } = useAuth();
  const title = unauthorized ? 'Access denied' : 'Page not found';
  usePageTitle(title);
  return (
    <div className="container section">
      <div className="prose-panel">
        <h1>{title}</h1>
        <p>{unauthorized ? 'Your account does not have permission to view this page.' : 'The address may be incorrect, or the page may have moved.'}</p>
        <div className="button-row">
          <Link className="button button-primary" to={unauthorized ? (user ? dashboardPath(user.role) : '/login') : '/'}>
            {unauthorized ? (user ? 'Go to your dashboard' : 'Log in') : 'Return home'}
          </Link>
          <Link className="button button-outline" to="/jobs">Find jobs</Link>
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
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />
          {['about', 'employers', 'ngos', 'contact', 'privacy'].map(page => (
            <Route key={page} path={`/${page}`} element={<InformationPage page={page} />} />
          ))}
          <Route path="/login" element={<AuthRoute guestOnly><AuthPage key="login" /></AuthRoute>} />
          <Route path="/register" element={<AuthRoute guestOnly><AuthPage key="register" isRegistration /></AuthRoute>} />
          <Route path="/unauthorized" element={<MissingPage unauthorized />} />
          {Object.keys(roleLabels).map(role => (
            <Route key={role} path={dashboardPath(role)} element={<AuthRoute role={role}><DashboardPage /></AuthRoute>} />
          ))}
          <Route path="*" element={<MissingPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
