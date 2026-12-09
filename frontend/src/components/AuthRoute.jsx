import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

export function dashboardPath(role) {
  return `/${role}/dashboard`;
}

export default function AuthRoute({ role, guestOnly = false, children }) {
  const { t } = useTranslation();
  const { user, status, retry } = useAuth();
  if (status === 'loading') return <p className="container section" role="status">{t("Checking your session…")}</p>;
  if (status === 'error') {
    return (
      <div className="container section space-y-3">
        <p role="alert">{t("Unable to check your session.")}</p>
        <button type="button" className="button button-outline" onClick={retry}>{t("Try again")}</button>
      </div>
    );
  }
  if (guestOnly && user) return <Navigate to={dashboardPath(user.role)} replace />;
  if (role && !user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/unauthorized" replace />;
  return children;
}
