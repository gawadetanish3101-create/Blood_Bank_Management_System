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
  Sparkles,
  Stethoscope,
  Zap,
} from 'lucide-react';
import { api } from '../api';

const TICKER_MESSAGES = [
  'BIO-TELEMETRY ONLINE // 12 MYSQL TABLES SYNCHRONIZED',
  'CROSS-MATCH ENGINE // 8 ABO/RH BLOOD GROUPS MONITORED',
  'LAB SAFETY GATE // HIV • HEPATITIS • MALARIA SCREENING ACTIVE',
  'REGIONAL DISPATCH // MUMBAI • PUNE • THANE • NASHIK • NAGPUR',
];

const QUICK_COMPAT = {
  'O-': 'Universal Red-Cell Donor • Can donate to all 8 groups',
  'O+': 'High Demand • Compatible with O+, A+, B+, AB+',
  'A-': 'Rare Negative • Compatible with A-, A+, AB-, AB+',
  'A+': 'Receives from O-, O+, A-, A+ • Donates to A+, AB+',
  'B-': 'Rare Negative • Compatible with B-, B+, AB-, AB+',
  'B+': 'Receives from O-, O+, B-, B+ • Donates to B+, AB+',
  'AB-': 'Universal Plasma Donor • Rare Rh-negative group',
  'AB+': 'Universal Recipient • Can receive from all 8 blood groups',
};

export default function HomeView({ onNavigate, effectsActive = true }) {
  const [counts, setCounts] = useState(null);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [activeBlood, setActiveBlood] = useState('O-');

  useEffect(() => {
    api
      .getDashboard()
      .then((res) => setCounts(res.counts))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!effectsActive) return undefined;
    const id = setInterval(() => {
      setTickerIdx((i) => (i + 1) % TICKER_MESSAGES.length);
    }, 3200);
    return () => clearInterval(id);
  }, [effectsActive]);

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
      <section className="landing-hero full-stage" aria-label="Welcome to HemoPulse">
        <div className="hero-content-col">
          <div className="hero-ticker">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{TICKER_MESSAGES[tickerIdx]}</span>
          </div>

          <h3 className="landing-title">
            Next-Gen Blood Bank Telemetry &amp; Life-Link OS
          </h3>

          <p className="landing-lead">
            Full-spectrum command center for <code>Blood_Bank_Management_System</code>. Watch compatible blood stock,
            lab screenings, emergency hospital dispatches, and donor registries pulse together in real time.
          </p>

          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-glow" onClick={() => onNavigate('dashboard')}>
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

          {/* Interactive Instant ABO Scanner */}
          <div className="quick-blood-strip">
            <div className="quick-blood-head">
              <Sparkles size={14} color="#38bdf8" aria-hidden="true" />
              <span>INSTANT ABO/RH TELEMETRY SCANNER</span>
            </div>
            <div className="pill-row">
              {Object.keys(QUICK_COMPAT).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className={`scan-pill ${activeBlood === bg ? 'active' : ''}`}
                  aria-pressed={activeBlood === bg}
                  onClick={() => setActiveBlood(bg)}
                >
                  {bg}
                </button>
              ))}
            </div>
            <div className="scan-readout">
              <strong className="mono" style={{ color: '#fda4af' }}>[{activeBlood}]</strong>{' '}
              <span>{QUICK_COMPAT[activeBlood]}</span>
            </div>
          </div>
        </div>

        <div className={`bio-orb-stage large ${effectsActive ? 'animated' : ''}`} aria-hidden="true">
          <div className="shockwave-ring s1" />
          <div className="shockwave-ring s2" />
          <div className="bio-ring bio-ring-1" />
          <div className="bio-ring bio-ring-2" />
          <div className="bio-ring bio-ring-3" />
          <div className="bio-core large-core">
            <Droplets size={42} />
            <span className="core-tag">{activeBlood}</span>
          </div>
          <span className="orbit-chip top">O- UNIVERSAL</span>
          <span className="orbit-chip right">LIVE STOCK: {counts?.totalUnits ?? 182}u</span>
          <span className="orbit-chip bottom">AB+ RECEIVER</span>
          <span className="orbit-chip left">DONORS: {counts?.totalDonors ?? 10}</span>
        </div>

        <div className="ecg-ribbon" aria-hidden="true">
          <svg viewBox="0 0 900 48" preserveAspectRatio="none" className="ecg-ribbon-svg">
            <path
              className={`ecg-line ${effectsActive ? 'animated-wide' : ''}`}
              d="M0,26 L90,26 L108,26 L118,12 L129,40 L141,4 L154,44 L166,26 L260,26 L274,18 L286,26 L410,26 L422,12 L433,40 L445,4 L458,44 L470,26 L580,26 L594,18 L606,26 L730,26 L742,12 L753,40 L765,4 L778,44 L790,26 L900,26"
            />
          </svg>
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
              <button key={mod.title} type="button" className="bento-card holo-card" onClick={() => onNavigate(mod.target)}>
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
