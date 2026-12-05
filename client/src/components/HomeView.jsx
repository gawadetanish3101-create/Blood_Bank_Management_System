import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Hospital,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  Zap,
} from 'lucide-react';
import { api } from '../api';

export default function HomeView({ onNavigate }) {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    api
      .getDashboard()
      .then((res) => setCounts(res.counts))
      .catch(() => {});
  }, []);

  const modules = [
    {
      title: 'Donor & Appointment Registry',
      desc: 'Register eligible donors (age >= 18), track blood groups, and schedule donation visits.',
      tables: ['donor', 'appointment'],
      target: 'donor',
      icon: HeartHandshake,
      color: 'var(--crimson)',
      bg: 'var(--crimson-soft)',
    },
    {
      title: 'Live Blood Stock & Banks',
      desc: 'Monitor Whole Blood, Plasma & Platelets inventory with collection and expiry dates.',
      tables: ['blood_stock', 'blood_bank'],
      target: 'blood_stock',
      icon: Droplets,
      color: '#fb7185',
      bg: 'rgba(244, 63, 94, 0.18)',
    },
    {
      title: 'Emergency Requests & Ledger',
      desc: 'Track high-priority hospital blood requests and log issue, transfer & return transactions.',
      tables: ['blood_request', 'blood_transaction'],
      target: 'blood_request',
      icon: Zap,
      color: 'var(--amber)',
      bg: 'var(--amber-soft)',
    },
    {
      title: 'Lab Safety Screening',
      desc: 'Audit HIV, Hepatitis & Malaria lab results alongside donation volume & hemoglobin checks.',
      tables: ['blood_test', 'blood_donation'],
      target: 'blood_test',
      icon: FlaskConical,
      color: 'var(--emerald)',
      bg: 'var(--emerald-soft)',
    },
    {
      title: 'Hospitals & Recipients',
      desc: 'Coordinate affiliated hospitals, registration records, and patient blood allocations.',
      tables: ['hospital', 'recipient'],
      target: 'recipient',
      icon: Hospital,
      color: 'var(--cyan)',
      bg: 'var(--cyan-soft)',
    },
    {
      title: 'Doctors & Clinical Staff',
      desc: 'Manage licensed hospital physicians, specializations, staff roles, and payroll records.',
      tables: ['doctor', 'staff'],
      target: 'doctor',
      icon: Stethoscope,
      color: 'var(--violet)',
      bg: 'var(--violet-soft)',
    },
  ];

  return (
    <>
      <section className="landing-hero" aria-label="Welcome to HemoPulse">
        <div>
          <div className="hero-eyebrow">
            <span className="pulse-dot" aria-hidden="true" />
            <span>MYSQL 8.0 • 12 RELATIONAL TABLES • BIO-TELEMETRY UI</span>
          </div>
          <h3 className="landing-title">HemoPulse Blood Bank Management System</h3>
          <p className="landing-lead">
            A real-time bio-telemetry command portal engineered for{' '}
            <code>Blood_Bank_Management_System</code>. Track compatible blood stock, screen lab results, dispatch
            urgent hospital requests, and manage every database entity from one futuristic workspace.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('dashboard')}>
              <LayoutDashboard size={17} aria-hidden="true" />
              <span>Launch Command Dashboard</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('blood_stock')}>
              <Droplets size={17} aria-hidden="true" />
              <span>Explore Blood Stock</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('donor')}>
              <HeartHandshake size={17} aria-hidden="true" />
              <span>Donor Registry</span>
            </button>
          </div>
        </div>

        <div className="bio-orb-stage" aria-hidden="true">
          <div className="bio-ring bio-ring-1" />
          <div className="bio-ring bio-ring-2" />
          <div className="bio-ring bio-ring-3" />
          <div className="bio-core">
            <Droplets size={34} />
          </div>
          <span className="orbit-chip top">O- UNIVERSAL</span>
          <span className="orbit-chip right">A+ / B+</span>
          <span className="orbit-chip bottom">AB+ RECEIVER</span>
          <span className="orbit-chip left">SAFE LAB</span>
        </div>
      </section>

      <div className="kpi-grid">
        <div className="kpi-card" style={{ cursor: 'default' }}>
          <div>
            <div className="kpi-label">MySQL Schema</div>
            <div className="kpi-value">12 Tables</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--cyan-soft)', color: 'var(--cyan)' }} aria-hidden="true">
            <Database size={20} />
          </span>
        </div>
        <button type="button" className="kpi-card" onClick={() => onNavigate('donor')}>
          <div>
            <div className="kpi-label">Active Donors</div>
            <div className="kpi-value">{counts?.totalDonors ?? '—'}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson)' }} aria-hidden="true">
            <HeartHandshake size={20} />
          </span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onNavigate('blood_stock')}>
          <div>
            <div className="kpi-label">Units In Stock</div>
            <div className="kpi-value">{counts?.totalUnits ?? '—'}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'rgba(244, 63, 94, 0.2)', color: '#fb7185' }} aria-hidden="true">
            <Activity size={20} />
          </span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onNavigate('blood_bank')}>
          <div>
            <div className="kpi-label">Partner Network</div>
            <div className="kpi-value">
              {counts ? `${counts.totalBanks + counts.totalHospitals}` : '—'}
            </div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }} aria-hidden="true">
            <Building2 size={20} />
          </span>
        </button>
      </div>

      <section className="panel" aria-labelledby="modules-heading">
        <div className="panel-header">
          <div>
            <h3 id="modules-heading" className="panel-title">System Modules</h3>
            <p className="panel-subtitle">Click any module card to jump directly to its live records</p>
          </div>
        </div>
        <div className="bento-grid">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button key={mod.title} type="button" className="bento-card" onClick={() => onNavigate(mod.target)}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span className="kpi-icon" style={{ background: mod.bg, color: mod.color }} aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <ArrowRight size={16} color="#94a3b8" aria-hidden="true" />
                  </div>
                  <h4>{mod.title}</h4>
                  <p>{mod.desc}</p>
                </div>
                <div className="pill-row">
                  {mod.tables.map((t) => (
                    <span key={t} className="pill pill-blue">{t}</span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel hud-panel" aria-labelledby="er-flow-heading">
        <div className="panel-header">
          <div>
            <h3 id="er-flow-heading" className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="#34d399" aria-hidden="true" />
              <span>Relational MySQL Architecture</span>
            </h3>
            <p className="panel-subtitle">Foreign-key data pipelines modeled from <code>database/schema.sql</code></p>
          </div>
        </div>
        <div className="schema-flow-grid">
          <div className="schema-pipe">
            <span className="schema-pipe-title">1. Donation &amp; Screening Pipeline</span>
            <div className="schema-nodes">
              <span className="pill pill-blood">donor</span>
              <span>→</span>
              <span className="pill pill-amber">blood_donation</span>
              <span>→</span>
              <span className="pill pill-green">blood_test</span>
            </div>
          </div>
          <div className="schema-pipe">
            <span className="schema-pipe-title">2. Inventory &amp; Dispatch Ledger</span>
            <div className="schema-nodes">
              <span className="pill pill-blue">blood_bank</span>
              <span>→</span>
              <span className="pill pill-blood">blood_stock</span>
              <span>→</span>
              <span className="pill pill-green">blood_transaction</span>
            </div>
          </div>
          <div className="schema-pipe">
            <span className="schema-pipe-title">3. Hospital &amp; Recipient Care</span>
            <div className="schema-nodes">
              <span className="pill pill-blue">hospital</span>
              <span>→</span>
              <span className="pill pill-amber">recipient</span>
              <span>→</span>
              <span className="pill pill-red">blood_request</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
