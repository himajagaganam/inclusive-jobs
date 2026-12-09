import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function AuthPage({ isRegistration = false }) {
  const { signIn, register } = useAuth();
  const [params] = useSearchParams();
  const requestedRole = params.get('role');
  const [role, setRole] = useState(['employer', 'ngo'].includes(requestedRole) ? requestedRole : 'seeker');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const title = isRegistration ? 'Create an account' : 'Log in';
  usePageTitle(title);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (isRegistration) await register(fields);
      else await signIn(fields);
    } catch (requestError) {
      setError(requestError.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container section auth-layout">
      <div className="auth-aside">
        <img src="/inclusive-workplace.webp" width="1200" height="800" alt="" />
        <div><p className="auth-aside-title">Talent Beyond Barriers</p><Link to="/jobs">Explore jobs <ArrowRight size={17} aria-hidden="true" /></Link></div>
      </div>
      <div className="card auth-card">
      <h1>{title}</h1>
      <p className="muted">{isRegistration ? 'Choose the account type that fits how you’ll use InclusiveJobs.' : 'Access your InclusiveJobs account.'}</p>
      <form className="space-y-4" onSubmit={submit} aria-busy={submitting}>
        {isRegistration && (
          <label className="field">
            Full name
            <input name="fullName" autoComplete="name" maxLength={120} required />
          </label>
        )}
        <label className="field">
          Email address
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <div>
          <label className="field" htmlFor="password">Password</label>
          <div className="password-row">
            <input className="field-input min-w-0 flex-1" id="password" name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegistration ? 'new-password' : 'current-password'}
              aria-describedby={isRegistration ? 'password-help' : undefined} required />
            <button className="button button-outline password-toggle" type="button" aria-controls="password"
              onClick={() => setShowPassword(visible => !visible)}>
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
            </button>
          </div>
          {isRegistration && <p id="password-help" className="mt-2 text-sm">Use at least 12 characters with a letter and a number or symbol. Maximum 72 UTF-8 bytes.</p>}
        </div>
        {isRegistration && (
          <>
            <div className="field">
              <label htmlFor="account-type">Account type</label>
              <select id="account-type" name="role" value={role} onChange={event => setRole(event.target.value)}>
                <option value="seeker">Job seeker</option>
                <option value="employer">Employer</option>
                <option value="ngo">NGO</option>
              </select>
            </div>
            {role !== 'seeker' && (
              <label className="field">
                Organization name
                <input name="organizationName" autoComplete="organization" maxLength={160} required />
              </label>
            )}
          </>
        )}
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" className="button button-primary auth-submit" disabled={submitting}>
          {submitting ? 'Please wait…' : title}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>
      <Link to={isRegistration ? '/login' : '/register'} className="text-link">
        {isRegistration ? 'Already have an account? Log in' : 'Create an account'}
      </Link>
      </div>
    </div>
  );
}
