import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUp,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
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

const REGIONAL_HUBS = [
  { city: 'MUMBAI', name: 'Mumbai Central Blood Hub', area: 'Parel Medical Corridor', status: '24/7 Dispatch' },
  { city: 'PUNE', name: 'Pune Regional Blood Bank', area: 'Shivajinagar Health Zone', status: '24/7 Active' },
  { city: 'THANE', name: 'Thane Trauma Blood Center', area: 'Eastern Express Wing', status: '24/7 Ready' },
  { city: 'NASHIK', name: 'Nashik Blood Reserve', area: 'Panchavati Clinical Campus', status: '24/7 Open' },
  { city: 'NAGPUR', name: 'Nagpur Medical Hub', area: 'Sitabuldi Hospital Grid', status: '24/7 Support' },
];

const BLOOD_ORDER = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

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
  const [stockRows, setStockRows] = useState([]);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [activeBlood, setActiveBlood] = useState('O-');
  const [copiedKey, setCopiedKey] = useState('');
  const [bagShakePhase, setBagShakePhase] = useState(0);
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0, sx: 68, sy: 46 });
  const [eligChecks, setEligChecks] = useState({
    age: true,
    weight: true,
    gap: true,
    healthy: true,
  });

  const eligList = [
    { key: 'age', label: 'Age 18 – 65 Years' },
    { key: 'weight', label: 'Body Weight >= 50 kg' },
    { key: 'gap', label: '90+ Days Since Last Donation' },
    { key: 'healthy', label: 'Healthy & Fever-Free Today' },
  ];
  const passedCount = Object.values(eligChecks).filter(Boolean).length;
  const isEligible = passedCount === eligList.length;

  function toggleElig(key) {
    setEligChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function triggerBagShake() {
    setBagShakePhase((prev) => (prev === 1 ? 2 : 1));
  }

  function handleBagTap(e) {
    if (e.target.closest('.bag-group-select-wrap')) return;
    triggerBagShake();
  }

  const animatedDonors = useCountUp(counts ? counts.totalDonors : null);
  const animatedUnits = useCountUp(counts ? counts.totalUnits : null);
  const animatedNetwork = useCountUp(counts ? counts.totalBanks + counts.totalHospitals : null);

  function handleHeroMouseMove(e) {
    if (!effectsActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setHeroTilt({
      x: Number(((px - 0.5) * 16).toFixed(2)),
      y: Number(((0.5 - py) * 14).toFixed(2)),
      sx: Math.round(px * 100),
      sy: Math.round(py * 100),
    });
  }

  function resetHeroTilt() {
    setHeroTilt({ x: 0, y: 0, sx: 68, sy: 46 });
  }

  const activeReserve = useMemo(() => {
    if (!stockRows.length) {
      return {
        units: counts?.totalUnits ?? 182,
        fillPct: 74,
        label: 'RESERVE',
      };
    }
    const totalsByGroup = new Map();
    for (const row of stockRows) {
      const bg = row.blood_group;
      const units = Number(row.total_units ?? row.units_available ?? 0);
      totalsByGroup.set(bg, (totalsByGroup.get(bg) || 0) + units);
    }
    const units = totalsByGroup.get(activeBlood) ?? 0;
    const maxUnits = Math.max(...totalsByGroup.values(), 1);
    const fillPct = units === 0 ? 22 : Math.round(38 + (units / maxUnits) * 48);
    return {
      units,
      fillPct,
      label: `${activeBlood} STOCK`,
    };
  }, [stockRows, activeBlood, counts]);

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
      .getPublicOverview()
      .then((res) => {
        if (res?.counts) setCounts(res.counts);
        if (Array.isArray(res?.stockByGroup)) setStockRows(res.stockByGroup);
      })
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
      <section
        className="landing-hero full-stage"
        aria-label="Welcome to LifeLine Hub"
        style={{ '--spot-x': `${heroTilt.sx}%`, '--spot-y': `${heroTilt.sy}%` }}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={resetHeroTilt}
      >
        <div className="hero-cursor-spotlight" aria-hidden="true" />
        <div className="hero-content-col">
          <div className="hero-ticker">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{TICKER_MESSAGES[tickerIdx]}</span>
          </div>

          <h2 className="landing-title">
            LifeLine Hub — Next-Gen Blood Bank Telemetry OS
          </h2>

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

        <div
          className={`bio-orb-stage large tilt-stage ${effectsActive ? 'animated' : ''}`}
          style={{ '--tilt-x': `${heroTilt.x}deg`, '--tilt-y': `${heroTilt.y}deg` }}
          aria-hidden="true"
        >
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

      {/* Hanging Animated Medical Blood Bag + 10-Second Donor Eligibility Checker */}
      <section className="panel bag-elig-panel" aria-labelledby="bag-elig-heading">
        <div className="panel-header">
          <div>
            <h3 id="bag-elig-heading" className="panel-title">Live Blood Reserve &amp; Donor Readiness</h3>
            <p className="panel-subtitle">
              Real-time infusion bag monitor paired with an instant 4-point donor eligibility check
            </p>
          </div>
          <span className={`pill ${isEligible ? 'pill-green' : 'pill-amber'}`}>
            {isEligible ? 'Ready for Donation' : `${passedCount}/4 Checks Met`}
          </span>
        </div>

        <div className="bag-elig-grid">
          {/* Left: Hanging Medical Blood Bag + Live IV Drip Chamber */}
          <div
            className={`blood-bag-stage ${bagShakePhase === 1 ? 'shake-a' : bagShakePhase === 2 ? 'shake-b' : ''}`}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) setBagShakePhase(0);
            }}
          >
            <div className="bag-hook-ring" aria-hidden="true" />
            <div className="bag-ports" aria-hidden="true">
              <span className="bag-port" />
              <span className="bag-port" />
            </div>

            <div className="blood-bag-body" onClick={handleBagTap} title="Click bag to shake">
              <div className="blood-bag-liquid" style={{ height: `${activeReserve.fillPct}%` }} aria-hidden="true">
                <svg className={`bag-wave ${effectsActive ? 'moving' : ''}`} viewBox="0 0 240 20" preserveAspectRatio="none">
                  <path d="M0,10 Q30,2 60,10 T120,10 Q150,2 180,10 T240,10 L240,20 L0,20 Z" />
                </svg>
                <span className="vial-bubble b1" />
                <span className="vial-bubble b2" />
              </div>

              <div className="blood-bag-label">
                <div className="bag-label-top mono">
                  <span>LIFELINE HUB</span>
                  <label className="bag-group-select-wrap" title="Select blood group">
                    <select
                      className="bag-group-select mono"
                      aria-label="Select reserve blood group"
                      value={activeBlood}
                      onChange={(e) => {
                        setActiveBlood(e.target.value);
                        triggerBagShake();
                      }}
                    >
                      {BLOOD_ORDER.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={11} className="bag-select-arrow" aria-hidden="true" />
                  </label>
                </div>
                <div className="bag-label-mid">
                  <strong>WHOLE BLOOD</strong>
                  <span className="mono">450 mL • CPDA-1</span>
                </div>
                <div className="bag-barcode" aria-hidden="true" />
                <div className="bag-label-foot mono">
                  <span>{activeReserve.label}</span>
                  <strong>{activeReserve.units} UNITS</strong>
                </div>
              </div>
            </div>

            {/* IV Drip Chamber + Falling Blood Drop */}
            <div className="iv-chamber" aria-hidden="true">
              <div className="iv-nozzle" />
              <span className={`iv-drop ${effectsActive ? 'dripping' : ''}`} />
              <div className="iv-pool" />
            </div>
            <div className="iv-tube" aria-hidden="true" />
            <span className="bag-tap-hint mono" aria-hidden="true">TAP BAG TO SHAKE</span>
          </div>

          {/* Right: Interactive 4-Step Eligibility Checker */}
          <div className="elig-card">
            <div className="elig-head">
              <div>
                <h4 className="elig-title">Can I Donate Today?</h4>
                <p className="elig-sub">Toggle all 4 clinical criteria to check instant eligibility</p>
              </div>
              <span className="elig-score mono">{passedCount}/4</span>
            </div>

            <div className="elig-progress-track" aria-hidden="true">
              <div
                className={`elig-progress-fill ${isEligible ? 'ready' : ''}`}
                style={{ width: `${(passedCount / eligList.length) * 100}%` }}
              />
            </div>

            <div className="elig-checks-grid">
              {eligList.map((item) => {
                const checked = eligChecks[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`elig-check-btn ${checked ? 'checked' : ''}`}
                    aria-pressed={checked}
                    onClick={() => toggleElig(item.key)}
                  >
                    <span className="elig-box" aria-hidden="true">
                      {checked && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className={`elig-verdict ${isEligible ? 'ok' : 'wait'}`}>
              <div className="elig-verdict-left">
                {isEligible ? <CheckCircle2 size={20} color="var(--emerald)" aria-hidden="true" /> : <ShieldCheck size={20} color="var(--amber)" aria-hidden="true" />}
                <div>
                  <strong>{isEligible ? 'ELIGIBLE TO DONATE' : 'WAIT RECOMMENDED'}</strong>
                  <span>
                    {isEligible
                      ? 'All 4 safety criteria met — you can book a donation slot now.'
                      : `Meet all 4 criteria (${4 - passedCount} remaining) before donating.`}
                  </span>
                </div>
              </div>

              <div className="elig-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!isEligible}
                  onClick={() => onNavigate('appointment')}
                >
                  <CalendarClock size={14} aria-hidden="true" />
                  <span>Book Slot</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate('donor')}
                >
                  <span>Donor Registry</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Helpline & Dispatch Contact Cards */}
      <section className="contact-footer" aria-label="Emergency Contact and Blood Bank Address">
        <div className="contact-footer-grid-bg" aria-hidden="true" />
        <div className="contact-beam" aria-hidden="true" />

        <div className="contact-footer-head">
          <div className="contact-head-left">
            <div className="contact-badges-row">
              <span className="contact-live-pill">
                <span className="pulse-dot" aria-hidden="true" />
                <span>LIVE 24/7 EMERGENCY COMMAND</span>
              </span>
              <span className="pill pill-blue">5 Regional Hubs Online</span>
            </div>
            <h3 className="contact-mega-title">Need Urgent Blood Support?</h3>
            <p className="contact-mega-sub">
              Direct 24&times;7 trauma helpline, hospital cross-match desk, and cold-chain blood bank headquarters.
            </p>
          </div>

          <button type="button" className="btn btn-primary btn-glow" onClick={() => onNavigate('dispatch')}>
            <Zap size={16} aria-hidden="true" />
            <span>Emergency Dispatch</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="contact-cards-grid">
          <button
            type="button"
            className="contact-card emerald-card holo-card"
            onClick={() => copyContact('phone', '7678009248, 9702082589', 'Helpline')}
            title="Click to copy emergency helpline numbers"
          >
            <div className="contact-card-top">
              <div className="contact-card-icon phone-pulse" aria-hidden="true">
                <PhoneCall size={22} />
              </div>
              <span className="contact-tag-badge mono">RESPONSE &lt; 30S</span>
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">24/7 Emergency Helpline</span>
              <strong className="contact-card-val mono">7678009248 &amp; 9702082589</strong>
              <p className="contact-card-note">Toll-free trauma &amp; emergency blood ambulance desk</p>
            </div>
            <div className="contact-card-foot">
              <span className="contact-action-tag">
                {copiedKey === 'phone' ? <Check size={14} color="var(--emerald)" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span>{copiedKey === 'phone' ? 'Copied to Clipboard' : 'Click to Copy Numbers'}</span>
              </span>
            </div>
          </button>

          <button
            type="button"
            className="contact-card cyan-card holo-card"
            onClick={() => copyContact('email', 'support@lifelinehub.org', 'Email')}
            title="Click to copy support email"
          >
            <div className="contact-card-top">
              <div className="contact-card-icon email-glow" aria-hidden="true">
                <Mail size={22} />
              </div>
              <span className="contact-tag-badge mono">LAB &amp; HOSPITAL DESK</span>
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">Dispatch &amp; Lab Support</span>
              <strong className="contact-card-val">support@lifelinehub.org</strong>
              <p className="contact-card-note">Hospital blood requests, lab queries &amp; donor sync</p>
            </div>
            <div className="contact-card-foot">
              <span className="contact-action-tag">
                {copiedKey === 'email' ? <Check size={14} color="var(--emerald)" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span>{copiedKey === 'email' ? 'Copied to Clipboard' : 'Click to Copy Email'}</span>
              </span>
            </div>
          </button>

          <button
            type="button"
            className="contact-card crimson-card holo-card"
            onClick={() => onNavigate('blood_bank')}
            title="View partnered blood banks"
          >
            <div className="contact-card-top">
              <div className="contact-card-icon pin-pulse" aria-hidden="true">
                <MapPin size={22} />
              </div>
              <span className="contact-tag-badge mono">HEADQUARTERS</span>
            </div>
            <div className="contact-card-body">
              <span className="contact-card-label">Central Blood Bank Address</span>
              <strong className="contact-card-val">Parel Medical Corridor, Mumbai - 400012</strong>
              <p className="contact-card-note">Open 24/7 &bull; Cross-Match Lab &amp; Rapid Dispatch</p>
            </div>
            <div className="contact-card-foot">
              <span className="contact-action-tag">
                <span>View Regional Blood Banks</span>
                <ArrowRight size={13} aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>

        {/* Bold Crimson Running Line for Regional Hospitals & Blood Banks */}
        <div className="hub-ribbon-marquee" aria-label="Regional Blood Bank Centers">
          <div className="hub-ribbon-track">
            {[...REGIONAL_HUBS, ...REGIONAL_HUBS].map((hub, idx) => (
              <span key={`${hub.city}-${idx}`} className="hub-ribbon-item">
                <Sparkles size={13} className="hub-ribbon-spark" aria-hidden="true" />
                <span>{`${hub.name} • ${hub.area} (${hub.status})`}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Site Footer */}
      <footer className="site-footer" aria-label="LifeLine Hub Footer">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <div className="site-footer-logo-row">
              <span className="site-footer-icon" aria-hidden="true">
                <Droplets size={20} />
              </span>
              <div>
                <strong>LifeLine Hub</strong>
                <span className="mono">BLOOD BANK NETWORK</span>
              </div>
            </div>
            <p className="site-footer-desc">
              Connecting voluntary donors, partner blood bank centers, and hospital care teams with real-time
              inventory and clinical screening visibility.
            </p>
          </div>

          <div className="site-footer-col">
            <h4 className="mono">PLATFORM</h4>
            <button type="button" onClick={() => onNavigate('dashboard')}>Command Dashboard</button>
            <button type="button" onClick={() => onNavigate('vials')}>Blood Vials &amp; Matrix</button>
            <button type="button" onClick={() => onNavigate('blood_stock')}>Live Blood Stock</button>
            <button type="button" onClick={() => onNavigate('dispatch')}>Emergency Dispatch</button>
          </div>

          <div className="site-footer-col">
            <h4 className="mono">OPERATIONS</h4>
            <button type="button" onClick={() => onNavigate('donor')}>Donor Registry</button>
            <button type="button" onClick={() => onNavigate('blood_bank')}>Blood Bank Centers</button>
            <button type="button" onClick={() => onNavigate('hospital')}>Partner Hospitals</button>
            <button type="button" onClick={() => onNavigate('blood_test')}>Lab Screenings</button>
          </div>

          <div className="site-footer-col">
            <h4 className="mono">NETWORK SUMMARY</h4>
            <p className="site-footer-stat">
              {counts?.totalDonors ?? 10} registered donors &bull; {counts?.totalBanks ?? 10} partner blood banks
            </p>
            <button
              type="button"
              className="back-top-btn"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <span>Back to Top</span>
              <ArrowUp size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span className="site-footer-copy">
            <HeartHandshake size={14} color="#fb7185" aria-hidden="true" />
            <span>LifeLine Hub Blood Bank Management System</span>
          </span>
          <span className="site-footer-right">
            12 MySQL tables &bull; Clinical inventory &amp; partner directory
          </span>
        </div>
      </footer>
    </>
  );
}
