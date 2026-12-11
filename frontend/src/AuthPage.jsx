import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Eye, EyeOff, Headset, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { api } from './api';

function AuthPage({ onAuthenticated }) {
  const isSignup = useLocation().pathname === '/signup';
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotice('');
    setBusy(true);
    const formData = new FormData(event.currentTarget);
    const values = Object.fromEntries(formData.entries());
    const payload = isSignup
      ? { name: values.name, email: values.email, password: values.password }
      : { email: values.email, password: values.password, rememberMe: values.rememberMe === 'on' };

    try {
      const response = await api.post(isSignup ? '/auth/signup' : '/auth/login', payload);
      onAuthenticated(response.data.data.user);
    } catch (error) {
      setNotice(error.response?.data?.message || 'Could not connect to the account service. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-showcase">
        <Link className="auth-brand" to="/">
          <span className="auth-brand-mark"><Headset size={21} /></span>
          <span>helpdesk<span className="auth-brand-dot">.</span></span>
        </Link>

        <div className="auth-showcase-content">
          <span className="auth-kicker"><Sparkles size={14} /> YOUR IT, IN GOOD HANDS</span>
          <h1>Support that<br />keeps you moving.</h1>
          <p>One calm place to get help, track requests, and get back to what matters.</p>

          <div className="auth-preview-card">
            <div className="auth-preview-top">
              <span className="auth-preview-icon"><ShieldCheck size={17} /></span>
              <span className="auth-preview-status"><i /> SUPPORT ONLINE</span>
            </div>
            <b>Your workspace, sorted.</b>
            <p>Tickets, helpful guides, and your support team — all within reach.</p>
            <div className="auth-preview-bottom">
              <span><Check size={13} /> Quick issue tracking</span>
              <span><Check size={13} /> Helpful IT guidance</span>
            </div>
          </div>
        </div>
        <div className="auth-showcase-footer">IT SUPPORT CENTER <span>·</span> HERE WHEN YOU NEED US</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <span className="auth-brand-mark"><Headset size={20} /></span>
          <b>helpdesk<span className="auth-brand-dot">.</span></b>
        </div>

        <div className="auth-form-wrap">
          <div className="auth-form-eyebrow">{isSignup ? 'GET STARTED' : 'WELCOME BACK'}</div>
          <h2>{isSignup ? 'Create your account' : 'Sign in to your account'}</h2>
          <p className="auth-form-intro">
            {isSignup ? 'Set up your workspace access in just a moment.' : 'Enter your details to access your support workspace.'}
          </p>

          <div className="auth-preview-notice">
            <ShieldCheck size={15} />
            <span>Your account is protected with a private session.</span>
          </div>

          {notice && <div className="auth-submit-notice" role="alert">{notice}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <label className="auth-field">
                <span>Full name</span>
                <span className="auth-input-wrap">
                  <UserRound size={17} />
                  <input name="name" type="text" autoComplete="name" placeholder="Your name" required />
                </span>
              </label>
            )}

            <label className="auth-field">
              <span>Work email</span>
              <span className="auth-input-wrap">
                <Mail size={17} />
                <input name="email" type="email" autoComplete="email" placeholder="you@company.com" required />
              </span>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={17} />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
                  minLength={isSignup ? 8 : undefined}
                  required
                />
                <button
                  className="auth-password-toggle"
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {isSignup ? (
              <label className="auth-consent">
                <input type="checkbox" required />
                <span>I agree to use this workspace in line with my organization's IT policies.</span>
              </label>
            ) : (
              <label className="auth-consent auth-remember">
                <input name="rememberMe" type="checkbox" />
                <span>Remember me on this device</span>
              </label>
            )}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? (isSignup ? 'Creating account...' : 'Signing in...') : (isSignup ? 'Create account' : 'Sign in')}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New to the support center?'}
            {' '}
            <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
          </p>
          <Link className="auth-back-link" to="/"><ArrowRight size={14} /> Back to dashboard</Link>
        </div>

        <div className="auth-form-footer">© 2026 Helpdesk IT Support Center</div>
      </section>
    </main>
  );
}

export default AuthPage;
