import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function dashboardPath(role) {
  return `/${role}/dashboard`;
}

export default function AuthRoute({ role, guestOnly = false, children }) {
  const { t } = useTranslation();
  const { user, status, retry } = useAuth();
  const location=useLocation();
  const applicationLink=value=>typeof value==='string' && /^\/seeker\/dashboard\?view=application&id=[1-9]\d{0,9}$/u.test(value);
  if (status === 'loading') return <p className="container section" role="status">{t("Checking your session…")}</p>;
  if (status === 'error') {
    return (
      <div className="container section space-y-3">
        <p role="alert">{t("Unable to check your session.")}</p>
        <button type="button" className="button button-outline" onClick={retry}>{t("Try again")}</button>
      </div>
    );
  }
  if (guestOnly && user) {
    const next=location.state?.applicationLink;
    return <Navigate to={user.role==='seeker' && applicationLink(next) ? next : dashboardPath(user.role)} replace />;
  }
  if (role && !user) {
    const destination=location.pathname+location.search;
    return <Navigate to="/login" state={role==='seeker' && applicationLink(destination) ? {applicationLink:destination} : null} replace />;
  }
  if (role && user.role !== role) return <Navigate to="/unauthorized" replace />;
  return children;
}
