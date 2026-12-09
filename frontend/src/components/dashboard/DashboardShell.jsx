import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { ChevronRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { Link } from 'react-router';
import { dashboardPath } from '../AuthRoute.jsx';
import { LogoutButton } from '../layout/SiteLayout.jsx';

export default function DashboardShell({ user, title, view, items, children }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="container section">
      <nav aria-label={t("Breadcrumb")} className="breadcrumbs"><Link to="/">{t("Home")}</Link><ChevronRight size={15} aria-hidden="true" /><span aria-current="page">{t("Dashboard")}</span></nav>
      <div className="dashboard">
        <aside className="dashboard-sidebar">
          <button className="button button-outline dashboard-menu-button" type="button"
            onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="dashboard-nav">
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            {open ? t("Close dashboard menu") : t("Dashboard menu")}
          </button>
          <nav id="dashboard-nav" aria-label={t("Dashboard navigation")} className={open ? 'dashboard-nav is-open' : 'dashboard-nav'}>
            <Link className={view === 'overview' ? 'active' : undefined} aria-current={view === 'overview' ? 'page' : undefined}
              to={dashboardPath(user.role)} onClick={() => setOpen(false)}><LayoutDashboard size={18} aria-hidden="true" /> {t("Overview")}</Link>
            {items.map(([label, key]) => <Link key={key} to={key.startsWith('/') ? key : `?view=${key}`}
              className={view === key ? 'active' : undefined} aria-current={view === key ? 'page' : undefined}
              onClick={() => setOpen(false)}>{t(label)}</Link>)}
          </nav>
        </aside>
        <div className="dashboard-body">
          <header className="dashboard-header">
            <div><h1>{title}</h1><p>{user.fullName || user.email}</p></div>
            <LogoutButton />
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}
