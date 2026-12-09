import { useState } from 'react';
import { ChevronRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { dashboardPath } from '../AuthRoute.jsx';
import { LogoutButton } from '../layout/SiteLayout.jsx';

const links = {
  seeker: [['Find jobs', '/jobs'], ['Support guidance', '/contact']],
  employer: [['Employer guidance', '/employers'], ['Public listings', '/jobs']],
  ngo: [['NGO guidance', '/ngos'], ['Public listings', '/jobs']],
  admin: [['Project information', '/about'], ['Privacy information', '/privacy']],
};

export default function DashboardShell({ user, title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="container section">
      <nav aria-label="Breadcrumb" className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={15} aria-hidden="true" /><span aria-current="page">Dashboard</span></nav>
      <div className="dashboard">
        <aside className="dashboard-sidebar">
          <button className="button button-outline dashboard-menu-button" type="button"
            onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="dashboard-nav">
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            {open ? 'Close dashboard menu' : 'Dashboard menu'}
          </button>
          <nav id="dashboard-nav" aria-label="Dashboard navigation" className={open ? 'dashboard-nav is-open' : 'dashboard-nav'}>
            <NavLink end to={dashboardPath(user.role)}><LayoutDashboard size={18} aria-hidden="true" /> Overview</NavLink>
            {links[user.role].map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}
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
