import { useTranslation } from 'react-i18next';
import { Suspense } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { LogOut, Menu, X } from 'lucide-react';
import { dashboardPath } from '../AuthRoute.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import AssistantLauncher from '../assistant/AssistantLauncher.jsx';
import AccessibilityTools from './AccessibilityTools.jsx';
import Status from '../ui/Status.jsx';

const links = [
  ['Home', '/'], ['Find Jobs', '/jobs'], ['For Employers', '/employers'],
  ['For NGOs', '/ngos'], ['About Us', '/about'],
];

export function Brand() {
  const { t } = useTranslation();
  return (
    <Link to="/" className="brand">
      <img src="/brand.svg" alt="" width="40" height="40" />
      <span>InclusiveJobs<small>{t("Talent Beyond Barriers")}</small></span>
    </Link>
  );
}

export function LogoutButton() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    setError('');
    try {
      await signOut();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="button button-outline" type="button" onClick={logout} disabled={busy}>
        <LogOut size={16} aria-hidden="true" />{busy ? t("Logging out…") : t("Log out")}
      </button>
      {error && <p className="form-error" role="alert">{t(error)}</p>}
    </div>
  );
}

function Header() {
  const { t } = useTranslation();
  const { user, status } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }}>
      <div className="container header-inner">
        <Brand />
        <AccessibilityTools />
        <AssistantLauncher />
        <button ref={menuButton} className="menu-button button button-outline" type="button" aria-expanded={menuOpen}
          aria-controls="site-menu" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          {menuOpen ? t("Close menu") : t("Menu")}
        </button>
        <div className={menuOpen ? 'site-menu is-open' : 'site-menu'} id="site-menu">
          <nav aria-label={t("Main navigation")}>
            {links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}>{t(label)}</NavLink>)}
          </nav>
          {status !== 'loading' && <div className="header-actions">
            {user ? <>
              <Link className="button button-primary" to={dashboardPath(user.role)}>{t("Dashboard")}</Link>
              {!pathname.endsWith('/dashboard') && <LogoutButton />}
            </> : <>
              <Link className="button button-quiet" to="/login">{t("Log in")}</Link>
              <Link className="button button-primary" to="/register">{t("Get Started")}</Link>
            </>}
          </div>}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div><Brand /><p>{t("Employment discovery with workplace accessibility in view.")}</p></div>
        <nav aria-label={t("Explore")}>
          <strong>{t("Explore")}</strong>
          <Link to="/jobs">{t("Find jobs")}</Link><Link to="/employers">{t("For employers")}</Link><Link to="/ngos">{t("For NGOs")}</Link>
        </nav>
        <nav aria-label={t("Project information")}>
          <strong>{t("Project information")}</strong>
          <Link to="/about">{t("About InclusiveJobs")}</Link><Link to="/contact">{t("Support guidance")}</Link><Link to="/accessibility">{t("Accessibility help")}</Link><Link to="/privacy">{t("Privacy")}</Link><Link to="/whatsapp">{t("WhatsApp preview")}</Link>
        </nav>
      </div>
      <div className="container footer-note">{t("InclusiveJobs · Talent Beyond Barriers")}</div>
    </footer>
  );
}

export default function SiteLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      <a href="#main-content" className="skip-link">{t("Skip to content")}</a>
      <Header />
      <main className="site-main" id="main-content" tabIndex={-1}>
        <Suspense fallback={<div className="container section"><Status kind="loading" /></div>}><Outlet /></Suspense>
      </main>
      <Footer />
    </>
  );
}
