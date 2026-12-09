import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { LogOut, Menu, X } from 'lucide-react';
import { dashboardPath } from '../AuthRoute.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const links = [
  ['Home', '/'], ['Find Jobs', '/jobs'], ['For Employers', '/employers'],
  ['For NGOs', '/ngos'], ['About Us', '/about'],
];

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src="/brand.svg" alt="" width="40" height="40" />
      <span>InclusiveJobs<small>Talent Beyond Barriers</small></span>
    </Link>
  );
}

export function LogoutButton() {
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
        <LogOut size={16} aria-hidden="true" />{busy ? 'Logging out…' : 'Log out'}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

function Header() {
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
        <button ref={menuButton} className="menu-button button button-outline" type="button" aria-expanded={menuOpen}
          aria-controls="site-menu" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          {menuOpen ? 'Close menu' : 'Menu'}
        </button>
        <div className={menuOpen ? 'site-menu is-open' : 'site-menu'} id="site-menu">
          <nav aria-label="Main navigation">
            {links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          </nav>
          {status !== 'loading' && <div className="header-actions">
            {user ? <>
              <Link className="button button-primary" to={dashboardPath(user.role)}>Dashboard</Link>
              {!pathname.endsWith('/dashboard') && <LogoutButton />}
            </> : <>
              <Link className="button button-quiet" to="/login">Log in</Link>
              <Link className="button button-primary" to="/register">Get Started</Link>
            </>}
          </div>}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div><Brand /><p>Employment discovery with workplace accessibility in view.</p></div>
        <nav aria-label="Explore">
          <strong>Explore</strong>
          <Link to="/jobs">Find jobs</Link><Link to="/employers">For employers</Link><Link to="/ngos">For NGOs</Link>
        </nav>
        <nav aria-label="Project information">
          <strong>Project information</strong>
          <Link to="/about">About InclusiveJobs</Link><Link to="/contact">Support guidance</Link><Link to="/privacy">Privacy</Link>
        </nav>
      </div>
      <div className="container footer-note">InclusiveJobs · Talent Beyond Barriers</div>
    </footer>
  );
}

export default function SiteLayout() {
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
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Header />
      <main className="site-main" id="main-content" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
