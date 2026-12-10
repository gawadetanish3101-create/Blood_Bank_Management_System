import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';

const USERS_STORAGE_KEY = 'lifeline_portal_users_v1';

const DEFAULT_USERS = [
  { name: 'Tanish Gawade', email: 'admin@lifelinehub.com', password: 'lifeline123', role: 'Admin' },
  { name: 'Dr. Rajesh Mehta', email: 'rajesh.mehta@example.com', password: 'lifeline123', role: 'Doctor' },
  { name: 'Sunita Pawar', email: 'sunita.pawar@example.com', password: 'lifeline123', role: 'Staff' },
];

const ROLES = ['Admin', 'Doctor', 'Staff'];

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

export default function LoginView({ onLogin, effectsActive = true, theme = 'dark', onToggleTheme }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [role, setRole] = useState('Admin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  function handleQuickAccess() {
    const users = loadPortalUsers();
    const match = users.find((u) => u.role === role) || DEFAULT_USERS[0];
    setSubmitting(true);
    setTimeout(() => {
      onLogin(
        {
          email: match.email,
          role: match.role,
          name: match.name,
          loggedInAt: new Date().toISOString(),
        },
        rememberMe
      );
      setSubmitting(false);
    }, 200);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    const users = loadPortalUsers();

    if (mode === 'register') {
      const trimmedName = fullName.trim();
      if (!trimmedName) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
        setError('An account with this email already exists. Please sign in.');
        return;
      }

      const newUser = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
      };
      savePortalUsers([...users, newUser]);

      setSubmitting(true);
      setTimeout(() => {
        onLogin(
          {
            email: newUser.email,
            role: newUser.role,
            name: newUser.name,
            loggedInAt: new Date().toISOString(),
          },
          rememberMe
        );
        setSubmitting(false);
      }, 220);
      return;
    }

    // Real credential verification for Sign In
    const account = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!account || account.password !== password) {
      setError('Invalid email or password. Check your credentials or create an account.');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      onLogin(
        {
          email: account.email,
          role: account.role,
          name: account.name,
          loggedInAt: new Date().toISOString(),
        },
        rememberMe
      );
      setSubmitting(false);
    }, 220);
  }

  return (
    <main className="login-shell">
      {onToggleTheme && (
        <div className="login-theme-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to White Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Switch to White Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <>
                <Sun size={14} aria-hidden="true" />
                <span>White Mode</span>
              </>
            ) : (
              <>
                <Moon size={14} aria-hidden="true" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="login-grid">
        {/* Left Bio-Telemetry Showcase */}
        <section className="login-showcase" aria-label="LifeLine Hub Overview">
          <div className="brand" style={{ borderBottom: 'none', padding: 0, marginBottom: '1rem' }}>
            <div className="brand-icon" aria-hidden="true">
              <Droplets size={24} />
            </div>
            <div>
              <h1>LifeLine Hub</h1>
              <p>Blood Bank OS</p>
            </div>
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

          <div className={`bio-orb-stage large ${effectsActive ? 'animated' : ''}`} style={{ margin: '1.75rem auto 0.5rem' }} aria-hidden="true">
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
              <h1 id="login-title" style={{ margin: 0, fontSize: '1.35rem' }}>
                {mode === 'signin' ? 'Portal Sign In' : 'Create Portal Account'}
              </h1>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {mode === 'signin'
                  ? 'Authenticate with your registered credentials'
                  : 'Register a new Admin, Doctor, or Staff account'}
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
                  minLength={mode === 'register' ? 6 : 4}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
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

            <div className="remember-row">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label htmlFor="remember-me">Keep me signed in on this device</label>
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
                  ? `Register & Enter (${role})`
                  : `Sign In (${role})`}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          {mode === 'signin' && (
            <div className="portal-quick-footer">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                disabled={submitting}
                onClick={handleQuickAccess}
              >
                Quick Portal Access ({role})
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
