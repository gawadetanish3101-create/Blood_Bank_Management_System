import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { api } from '../api';

const USERS_STORAGE_KEY = 'lifeline_portal_users_v1';

const DEFAULT_USERS = [
  { name: 'Tanish Gawade', email: 'admin@lifelinehub.com', password: 'lifeline123', role: 'Admin' },
  { name: 'Dr. Rajesh Mehta', email: 'rajesh.mehta@example.com', password: 'lifeline123', role: 'Doctor' },
  { name: 'Sunita Pawar', email: 'sunita.pawar@example.com', password: 'lifeline123', role: 'Staff' },
];

const ROLES = ['Admin', 'Doctor', 'Staff'];

let gsiScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Unable to load Google Identity Services script.'));
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

function loadPortalUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_USERS;
}

function savePortalUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
}

export default function LoginView({ onLogin, onBackHome, onToast, effectsActive = true }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [role, setRole] = useState('Admin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [googleConfig, setGoogleConfig] = useState({ checked: false, enabled: false, clientId: '' });
  const [googleStatus, setGoogleStatus] = useState('idle'); // 'idle' | 'verifying' | 'error'
  const googleBtnRef = useRef(null);
  const googleFrameRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getAuthConfig()
      .then((cfg) => {
        if (cancelled) return;
        setGoogleConfig({
          checked: true,
          enabled: Boolean(cfg?.google_enabled && cfg?.google_client_id),
          clientId: cfg?.google_client_id || '',
        });
      })
      .catch(() => {
        if (!cancelled) setGoogleConfig({ checked: true, enabled: false, clientId: '' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGoogleCredential(response) {
    if (!response?.credential) {
      setError('Google sign-in was cancelled or no credential was returned.');
      return;
    }
    setError('');
    setGoogleStatus('verifying');
    setSubmitting(true);
    try {
      const result = await api.googleLogin(response.credential);
      onToast?.(`Signed in with Google as ${result.user.email}`);
      onLogin({
        ...result.user,
        loggedInAt: new Date().toISOString(),
      });
    } catch (err) {
      setGoogleStatus('error');
      const msg = err?.message || 'Google authentication failed.';
      setError(msg);
      onToast?.(msg, 'error');
    } finally {
      setSubmitting(false);
      setGoogleStatus('idle');
    }
  }

  useEffect(() => {
    const btnEl = googleBtnRef.current;
    if (!googleConfig.enabled || !googleConfig.clientId || !btnEl) return undefined;
    let cancelled = false;

    loadGoogleIdentityScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !btnEl) return;
        btnEl.replaceChildren();
        google.accounts.id.initialize({
          client_id: googleConfig.clientId,
          callback: handleGoogleCredential,
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
        });
        const frameEl = googleFrameRef.current;
        const rawWidth = frameEl?.getBoundingClientRect().width || btnEl.parentElement?.clientWidth || 440;
        const targetWidth = Math.max(260, Math.floor(rawWidth));
        const desiredScale = targetWidth >= 320 ? Math.min(1.22, Math.max(1.12, targetWidth / 400)) : 1;
        const gisWidth = Math.min(400, Math.max(220, Math.round(targetWidth / desiredScale)));
        const actualScale = Math.min(1.25, targetWidth / gisWidth);

        if (frameEl) {
          frameEl.style.height = `${Math.round(42 * actualScale)}px`;
        }
        btnEl.style.transform = actualScale > 1.005 ? `scale(${actualScale.toFixed(4)})` : '';

        google.accounts.id.renderButton(btnEl, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          logo_alignment: 'center',
          text: mode === 'register' ? 'signup_with' : 'signin_with',
          width: gisWidth,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setGoogleStatus('error');
          setError(err.message);
        }
      });

    return () => {
      cancelled = true;
      btnEl.replaceChildren();
      btnEl.style.transform = '';
      if (googleFrameRef.current) googleFrameRef.current.style.height = '';
    };
  }, [googleConfig.enabled, googleConfig.clientId, mode]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    if (mode === 'register') {
      const trimmedName = fullName.trim();
      if (!trimmedName) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await api.register({ full_name: trimmedName, email: trimmedEmail, password });
        onLogin({
          ...res.user,
          loggedInAt: new Date().toISOString(),
        });
        return;
      } catch (err) {
        // Fallback only when backend is unreachable (static preview mode)
        if (err.status && err.status !== 404 && err.status < 500) {
          setError(err.message);
          setSubmitting(false);
          return;
        }
      }

      const users = loadPortalUsers();
      if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
        setError('An account with this email already exists. Please sign in.');
        setSubmitting(false);
        return;
      }
      const newUser = { name: trimmedName, email: trimmedEmail, password, role };
      savePortalUsers([...users, newUser]);
      onLogin({
        email: newUser.email,
        role: newUser.role,
        name: newUser.name,
        loggedInAt: new Date().toISOString(),
      });
      setSubmitting(false);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.login({ email: trimmedEmail, password, role });
      onLogin({
        ...res.user,
        loggedInAt: new Date().toISOString(),
      });
      setSubmitting(false);
      return;
    } catch (err) {
      if (err.status && err.status !== 404 && err.status < 500) {
        setError(err.message);
        setSubmitting(false);
        return;
      }
    }

    // Offline static preview fallback
    const users = loadPortalUsers();
    const account = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!account || account.password !== password) {
      setError('Invalid email or password. Check your credentials or create an account.');
      setSubmitting(false);
      return;
    }
    onLogin({
      email: account.email,
      role: account.role,
      name: account.name,
      loggedInAt: new Date().toISOString(),
    });
    setSubmitting(false);
  }

  return (
    <main className="login-shell">
      <div className="login-bg-stage" aria-hidden="true">
        <img className="login-bg-photo" src="/lab-bg.jpg" alt="" />
        <div className="login-bg-scrim" />
        <div className="login-bg-grid" />
      </div>
      <div className="login-grid">
        {/* Left Bio-Telemetry Showcase */}
        <section className="login-showcase" aria-label="LifeLine Hub Overview">
          <div className="login-showcase-head">
            <div className="brand" style={{ borderBottom: 'none', padding: 0 }}>
              <div className="brand-icon" aria-hidden="true">
                <Droplets size={24} />
              </div>
              <div>
                <h1>LifeLine Hub</h1>
                <p>Blood Bank OS</p>
              </div>
            </div>
            {onBackHome && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onBackHome}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back to Home</span>
              </button>
            )}
          </div>

          <div className="hero-ticker">
            <span className="pulse-dot" aria-hidden="true" />
            <span>SECURE BIO-TELEMETRY PORTAL</span>
          </div>

          <h2 className="login-heading">
            Command Access for Real-Time Blood Bank Operations
          </h2>
          <p className="login-sub">
            Sign in to monitor live blood stock vials, run cross-match emergency dispatches, audit lab screenings, and
            manage all 12 relational MySQL tables.
          </p>

          <div className={`bio-orb-stage large ${effectsActive ? 'animated' : ''}`} aria-hidden="true">
            <div className="shockwave-ring s1" />
            <div className="shockwave-ring s2" />
            <div className="bio-ring bio-ring-1" />
            <div className="bio-ring bio-ring-2" />
            <div className="bio-core large-core">
              <ShieldCheck size={38} />
            </div>
            <span className="orbit-chip top">12 TABLES</span>
            <span className="orbit-chip right">ABO/RH SYNC</span>
            <span className="orbit-chip bottom">MYSQL 8.0</span>
            <span className="orbit-chip left">LAB SAFE</span>
          </div>
        </section>

        {/* Right Login / Register Card */}
        <section className="panel hud-panel login-card" aria-labelledby="login-title">
          <div className="login-card-head">
            <div className="login-lock-badge" aria-hidden="true">
              <Lock size={18} />
            </div>
            <div>
              <h2 id="login-title" style={{ margin: 0, fontSize: '1.35rem' }}>
                {mode === 'signin' ? 'Portal Sign In' : 'Create Portal Account'}
              </h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {mode === 'signin'
                  ? 'Authenticate with Google or your registered credentials'
                  : 'Register with Google or create a Donor account'}
              </p>
            </div>
          </div>

          {/* Sign In / Create Account Switcher */}
          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`role-pill ${mode === 'signin' ? 'active' : ''}`}
              onClick={() => switchMode('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`role-pill ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create Account
            </button>
          </div>

          {mode === 'signin' && (
            <div className="role-tabs" role="group" aria-label="Select portal role">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`role-pill ${role === r ? 'active' : ''}`}
                  aria-pressed={role === r}
                  onClick={() => setRole(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'register' && (
              <div className="field">
                <label htmlFor="login-name">
                  Full Name <span aria-hidden="true" style={{ color: 'var(--crimson)' }}>*</span>
                </label>
                <input
                  id="login-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Dr. Aarav Kulkarni"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="login-email">
                Email Address <span aria-hidden="true" style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete={mode === 'register' ? 'email' : 'username'}
                autocorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="admin@lifelinehub.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">
                Password <span aria-hidden="true" style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 4}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="remember-row" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <ShieldCheck size={14} color="var(--emerald)" aria-hidden="true" />
              <span>Session logs out automatically when you close this tab or browser.</span>
            </div>

            <button type="submit" className="btn btn-primary btn-glow" disabled={submitting} style={{ width: '100%' }}>
              {mode === 'register' ? (
                <UserPlus size={17} aria-hidden="true" />
              ) : (
                <UserCheck size={17} aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? 'Verifying...'
                  : mode === 'register'
                  ? 'Create Donor Account'
                  : `Sign In (${role})`}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <div className="portal-quick-footer">
            <div className="auth-divider" aria-hidden="true" style={{ marginTop: 0 }}>
              <span>or continue with</span>
            </div>
            <div className="google-auth-box" style={{ marginBottom: 0 }}>
              {googleConfig.enabled ? (
                <div className="google-btn-frame" ref={googleFrameRef}>
                  <div className="google-btn-slot" ref={googleBtnRef} aria-label="Sign in with Google" />
                </div>
              ) : (
                <button
                  type="button"
                  className="btn google-fallback-btn"
                  disabled={submitting}
                  onClick={() =>
                    setError('Google Sign-In requires GOOGLE_CLIENT_ID in .env (follow steps in AUTH.md).')
                  }
                >
                  <svg className="google-g-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z" />
                    <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.17 7.21 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.03 14.04A7.2 7.2 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.18l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.83 1.04 6.82l3.99 3.14c.98-2.94 3.73-5.21 6.97-5.21Z" />
                  </svg>
                  <span>{mode === 'register' ? 'Sign up with Google' : 'Sign in with Google'}</span>
                </button>
              )}
              {googleStatus === 'verifying' ? (
                <p className="google-setup-notice" role="status">
                  Verifying Google identity token with Django backend...
                </p>
              ) : googleConfig.checked && !googleConfig.enabled ? (
                <p className="google-setup-notice">
                  Set <code>GOOGLE_CLIENT_ID</code> &amp; <code>VITE_GOOGLE_CLIENT_ID</code> in <code>.env</code> (see{' '}
                  <code>AUTH.md</code>) to activate live Google Sign-In.
                </p>
              ) : (
                <p className="google-oauth-caption">
                  <span className="google-oauth-dot" aria-hidden="true" />
                  <span>OAuth 2.0 • Verified by Google Identity Services</span>
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
