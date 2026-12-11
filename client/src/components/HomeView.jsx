import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Copy,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Hospital,
  LayoutDashboard,
  Mail,
  MapPin,
  PhoneCall,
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

const REGIONAL_HUBS = [
  'Mumbai Central Blood Hub • Parel Medical Corridor • 24/7 Dispatch',
  'Pune Regional Blood Bank • Shivajinagar Health Zone • 24/7 Active',
  'Thane Trauma Blood Center • Eastern Express Wing • 24/7 Ready',
  'Nashik Blood Reserve • Panchavati Clinical Campus • 24/7 Open',
  'Nagpur Medical Hub • Sitabuldi Hospital Grid • 24/7 Support',
];

function useCountUp(target, duration = 650) {
  const [value, setValue] = useState(target ?? 0);

  useEffect(() => {
    if (target === null || target === undefined) return undefined;
    const end = Number(target) || 0;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || end === 0) {
      setValue(end);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(end * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    }

    setValue(0);
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return target === null || target === undefined ? '—' : value;
}

export default function HomeView({ onNavigate, onToast, effectsActive = true }) {
  const [counts, setCounts] = useState(null);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [activeBlood, setActiveBlood] = useState('O-');
  const [copiedKey, setCopiedKey] = useState('');

  const animatedDonors = useCountUp(counts ? counts.totalDonors : null);
  const animatedUnits = useCountUp(counts ? counts.totalUnits : null);
  const animatedNetwork = useCountUp(counts ? counts.totalBanks + counts.totalHospitals : null);

  async function copyContact(key, text, label) {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedKey(key);
    onToast?.(`${label} copied: ${text}`);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1600);
  }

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
      pillClass: 'pill-blood',
    },
    {
      title: 'Live Blood Stock & Banks',
      desc: 'Monitor Whole Blood, Plasma & Platelets inventory with collection and expiry dates.',
      tables: ['blood_stock', 'blood_bank'],
      target: 'blood_stock',
      icon: Droplets,
      color: '#fb7185',
      bg: 'rgba(244, 63, 94, 0.18)',
      pillClass: 'pill-blood',
    },
    {
      title: 'Emergency Requests & Ledger',
      desc: 'Track high-priority hospital blood requests and log issue, transfer & return transactions.',
      tables: ['blood_request', 'blood_transaction'],
      target: 'blood_request',
      icon: Zap,
      color: 'var(--amber)',
      bg: 'var(--amber-soft)',
      pillClass: 'pill-amber',
    },
    {
      title: 'Lab Safety Screening',
      desc: 'Audit HIV, Hepatitis & Malaria lab results alongside donation volume & hemoglobin checks.',
      tables: ['blood_test', 'blood_donation'],
      target: 'blood_test',
      icon: FlaskConical,
      color: 'var(--emerald)',
      bg: 'var(--emerald-soft)',
      pillClass: 'pill-green',
    },
    {
      title: 'Hospitals & Recipients',
      desc: 'Coordinate affiliated hospitals, registration records, and patient blood allocations.',
      tables: ['hospital', 'recipient'],
      target: 'recipient',
      icon: Hospital,
      color: 'var(--cyan)',
      bg: 'var(--cyan-soft)',
      pillClass: 'pill-blue',
    },
    {
      title: 'Doctors & Clinical Staff',
      desc: 'Manage licensed hospital physicians, specializations, staff roles, and payroll records.',
      tables: ['doctor', 'staff'],
      target: 'doctor',
      icon: Stethoscope,
      color: 'var(--violet)',
      bg: 'var(--violet-soft)',
      pillClass: 'pill-violet',
    },
  ];

  return (
    <>
      <section className="landing-hero full-stage" aria-label="Welcome to LifeLine Hub">
        <div className="hero-content-col">
          <div className="hero-ticker">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{TICKER_MESSAGES[tickerIdx]}</span>
          </div>

          <h3 className="landing-title">
            LifeLine Hub — Next-Gen Blood Bank Telemetry OS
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
              <strong className="mono scan-badge-tag">[{activeBlood}]</strong>{' '}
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

      <div className="kpi-grid home-kpi-stagger">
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
            <div className="kpi-value">{animatedDonors}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson)' }} aria-hidden="true">
            <HeartHandshake size={20} />
          </span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onNavigate('blood_stock')}>
          <div>
            <div className="kpi-label">Units In Stock</div>
            <div className="kpi-value">{animatedUnits}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'rgba(244, 63, 94, 0.2)', color: '#fb7185' }} aria-hidden="true">
            <Activity size={20} />
          </span>
        </button>
        <button type="button" className="kpi-card" onClick={() => onNavigate('blood_bank')}>
          <div>
            <div className="kpi-label">Partner Network</div>
            <div className="kpi-value">{animatedNetwork}</div>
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
        <div className="bento-grid home-module-stagger">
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
                    <span key={t} className={`pill ${mod.pillClass}`}>{t}</span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Animated Emergency Contact & Regional Hub Command Bar */}
      <footer className="contact-footer" aria-label="Emergency Contact and Blood Bank Address">
        <div className="contact-beam" aria-hidden="true" />
        <div className="contact-footer-head">
          <div className="contact-brand-left">
            <span className="contact-live-pill">
              <span className="pulse-dot" aria-hidden="true" />
              <span>LIVE 24/7 DISPATCH</span>
            </span>
            <span className="contact-heading-text">Emergency Helpline &amp; Command Center</span>
          </div>
          <span className="pill pill-blue">5 Regional Hubs Online</span>
        </div>

        <div className="contact-cards-grid">
          <button
            type="button"
            className="contact-card holo-card"
            onClick={() => copyContact('phone', '+91 22 4890 1122', 'Helpline')}
            title="Click to copy emergency helpline"
          >
            <div className="contact-card-icon phone-pulse" aria-hidden="true">
              <PhoneCall size={18} />
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">24/7 Emergency Helpline</span>
              <strong className="contact-card-val mono">+91 22 4890 1122</strong>
            </div>
            <span className="contact-action-tag">
              {copiedKey === 'phone' ? <Check size={14} color="var(--emerald)" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              <span>{copiedKey === 'phone' ? 'Copied' : 'Copy'}</span>
            </span>
          </button>

          <button
            type="button"
            className="contact-card holo-card"
            onClick={() => copyContact('email', 'support@lifelinehub.org', 'Email')}
            title="Click to copy support email"
          >
            <div className="contact-card-icon email-glow" aria-hidden="true">
              <Mail size={18} />
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">Dispatch &amp; Lab Support</span>
              <strong className="contact-card-val">support@lifelinehub.org</strong>
            </div>
            <span className="contact-action-tag">
              {copiedKey === 'email' ? <Check size={14} color="var(--emerald)" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
            </span>
          </button>

          <button
            type="button"
            className="contact-card holo-card"
            onClick={() => onNavigate('blood_bank')}
            title="View partnered blood banks"
          >
            <div className="contact-card-icon pin-pulse" aria-hidden="true">
              <MapPin size={18} />
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">Headquarters Address</span>
              <strong className="contact-card-val">Parel Medical Corridor, Mumbai - 400012</strong>
            </div>
            <span className="contact-action-tag">
              <span>Banks</span>
              <ArrowRight size={13} aria-hidden="true" />
            </span>
          </button>
        </div>

        <div className="city-marquee-wrap" aria-label="Regional Blood Bank Centers">
          <div className="city-marquee-track">
            {[...REGIONAL_HUBS, ...REGIONAL_HUBS].map((hub, idx) => (
              <span key={`${hub}-${idx}`} className="city-marquee-pill mono">
                <span className="marquee-dot" aria-hidden="true" />
                <span>{hub}</span>
              </span>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
