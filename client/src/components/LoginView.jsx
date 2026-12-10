import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';

const ROLES = [
  { id: 'Admin', email: 'admin@lifelinehub.com', label: 'Blood Bank Admin' },
  { id: 'Doctor', email: 'rajesh.mehta@example.com', label: 'Medical Doctor' },
  { id: 'Staff', email: 'sunita.pawar@example.com', label: 'Clinical Staff' },
];

export default function LoginView({ onLogin, effectsActive }) {
  const [role, setRole] = useState('Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function fillDemo(selectedRole = role) {
    const match = ROLES.find((r) => r.id === selectedRole) || ROLES[0];
    setRole(match.id);
    setEmail(match.email);
    setPassword('lifeline123');
    setError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      onLogin({
        email: trimmedEmail,
        role,
        name: trimmedEmail.split('@')[0],
        loggedInAt: new Date().toISOString(),
      });
      setSubmitting(false);
    }, 250);
  }

  return (
    <main className="login-shell">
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

          <div className={`bio-orb-stage ${effectsActive ? 'animated' : ''}`} style={{ margin: '1.25rem auto 0.5rem' }} aria-hidden="true">
            <div className="shockwave-ring s1" />
            <div className="shockwave-ring s2" />
            <div className="bio-ring bio-ring-1" />
            <div className="bio-ring bio-ring-2" />
            <div className="bio-core">
              <ShieldCheck size={32} />
            </div>
            <span className="orbit-chip top">12 TABLES</span>
            <span className="orbit-chip right">ABO/RH SYNC</span>
            <span className="orbit-chip bottom">MYSQL 8.0</span>
            <span className="orbit-chip left">LAB SAFE</span>
          </div>
        </section>

        {/* Right Login Card */}
        <section className="panel hud-panel login-card" aria-labelledby="login-title">
          <div className="login-card-head">
            <div className="login-lock-badge" aria-hidden="true">
              <Lock size={18} />
            </div>
            <div>
              <h1 id="login-title" style={{ margin: 0, fontSize: '1.35rem' }}>Sign In</h1>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Select your role and enter your portal credentials
              </p>
            </div>
          </div>

          <div className="role-tabs" role="group" aria-label="Select portal role">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`role-pill ${role === r.id ? 'active' : ''}`}
                aria-pressed={role === r.id}
                onClick={() => {
                  setRole(r.id);
                  if (email) setEmail(r.email);
                }}
              >
                {r.id}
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

            <div className="field">
              <label htmlFor="login-email">
                Email Address <span aria-hidden="true" style={{ color: 'var(--crimson)' }}>*</span>
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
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
                  minLength={4}
                  autoComplete="current-password"
                  placeholder="Enter password (min 4 chars)"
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

            <button type="submit" className="btn btn-primary btn-glow" disabled={submitting} style={{ width: '100%' }}>
              <UserCheck size={17} aria-hidden="true" />
              <span>{submitting ? 'Authenticating...' : `Enter LifeLine Hub (${role})`}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          <div className="demo-access-box">
            <div className="demo-access-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Sparkles size={14} color="#38bdf8" aria-hidden="true" />
                <strong>Instant Demo Access</strong>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo(role)}
              >
                Fill Demo Credentials
              </button>
            </div>
            <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Email: <span style={{ color: '#e2e8f0' }}>{ROLES.find((r) => r.id === role)?.email}</span> • Password:{' '}
              <span style={{ color: '#e2e8f0' }}>lifeline123</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
