import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Droplets,
  HeartHandshake,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../api';

const MODULE_IDS = new Set(['vials', 'dispatch', 'network', 'alerts']);

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const COMPATIBILITY = {
  'O-': { receive: ['O-'], donate: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] },
  'O+': { receive: ['O-', 'O+'], donate: ['O+', 'A+', 'B+', 'AB+'] },
  'A-': { receive: ['O-', 'A-'], donate: ['A-', 'A+', 'AB-', 'AB+'] },
  'A+': { receive: ['O-', 'O+', 'A-', 'A+'], donate: ['A+', 'AB+'] },
  'B-': { receive: ['O-', 'B-'], donate: ['B-', 'B+', 'AB-', 'AB+'] },
  'B+': { receive: ['O-', 'O+', 'B-', 'B+'], donate: ['B+', 'AB+'] },
  'AB-': { receive: ['O-', 'A-', 'B-', 'AB-'], donate: ['AB-', 'AB+'] },
  'AB+': { receive: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], donate: ['AB+'] },
};

const COMPONENT_COLORS = ['#f43f5e', '#38bdf8', '#a78bfa', '#34d399'];

const LOW_STOCK_THRESHOLD = 15;
const HIGH_STOCK_THRESHOLD = 25;

function getStockLevel(units) {
  if (units < LOW_STOCK_THRESHOLD) return { key: 'low', label: 'Low Stock' };
  if (units >= HIGH_STOCK_THRESHOLD) return { key: 'high', label: 'High Stock' };
  return { key: 'normal', label: 'Normal Stock' };
}

function polarPoint(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarPoint(cx, cy, r, startAngle);
  const end = polarPoint(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function KpiCountValue({ target, animated = true }) {
  const numeric = Number(target ?? 0);
  const [display, setDisplay] = useState(animated ? 0 : numeric);

  useEffect(() => {
    if (!animated || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) {
      setDisplay(numeric);
      return undefined;
    }
    let rafId = 0;
    const duration = 680;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numeric * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numeric, animated]);

  return <>{display}</>;
}

export default function DashboardView({ section = 'dashboard', onNavigate, onToast, onDataChange, effectsActive = true }) {
  const [data, setData] = useState(null);
  const [stockRows, setStockRows] = useState([]);
  const [donorRows, setDonorRows] = useState([]);
  const [testRows, setTestRows] = useState([]);
  const [bankRows, setBankRows] = useState([]);
  const [hospitalRows, setHospitalRows] = useState([]);
  const [recipientRows, setRecipientRows] = useState([]);

  const [selectedGroup, setSelectedGroup] = useState('O+');
  const [pulseAnimated, setPulseAnimated] = useState(true);
  const [openModule, setOpenModule] = useState(() => (MODULE_IDS.has(section) ? section : null));
  const [renderedModule, setRenderedModule] = useState(() => (MODULE_IDS.has(section) ? section : null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const closeTimerRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    if (MODULE_IDS.has(section)) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      setRenderedModule(section);
      setOpenModule(section);
    }
  }, [section]);

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  function toggleCommandModule(modId) {
    if (!modId) return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (openModule === modId) {
      setOpenModule(null);
      closeTimerRef.current = setTimeout(() => {
        setRenderedModule(null);
      }, 480);
    } else {
      setRenderedModule(modId);
      setOpenModule(modId);
      requestAnimationFrame(() => {
        drawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }

  // Emergency Dispatch Simulator state
  const [simGroup, setSimGroup] = useState('A+');
  const [simUnits, setSimUnits] = useState(10);
  const [simComponent, setSimComponent] = useState('Any');
  const [simRecipientId, setSimRecipientId] = useState('');
  const [dispatching, setDispatching] = useState(false);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const dash = await api.getDashboard();
      const safeRows = (table) =>
        api.getTableRows(table).catch((err) => (err?.status === 403 ? [] : []));

      const [stock, donors, tests, banks, hospitals, recipients] = await Promise.all([
        safeRows('blood_stock'),
        safeRows('donor'),
        safeRows('blood_test'),
        safeRows('blood_bank'),
        safeRows('hospital'),
        safeRows('recipient'),
      ]);
      setData(dash);
      setStockRows(stock);
      setDonorRows(donors);
      setTestRows(tests);
      setBankRows(banks);
      setHospitalRows(hospitals);
      setRecipientRows(recipients);
      if (!simRecipientId && recipients.length > 0) {
        setSimRecipientId(String(recipients[0].recipient_id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const groupMap = useMemo(() => {
    const map = new Map();
    for (const bg of BLOOD_GROUPS) {
      map.set(bg, { blood_group: bg, total_units: 0, batch_count: 0 });
    }
    for (const row of data?.stockByGroup || []) {
      map.set(row.blood_group, row);
    }
    return map;
  }, [data]);

  const maxGroupUnits = useMemo(() => {
    return Math.max(...[...groupMap.values()].map((v) => Number(v.total_units || 0)), 1);
  }, [groupMap]);

  const componentBreakdown = useMemo(() => {
    const map = new Map();
    let total = 0;
    for (const s of stockRows) {
      const key = s.component_type || 'Other';
      const units = Number(s.units_available || 0);
      map.set(key, (map.get(key) || 0) + units);
      total += units;
    }
    return {
      total: Math.max(total, 1),
      items: [...map.entries()].map(([name, units], idx) => ({
        name,
        units,
        color: COMPONENT_COLORS[idx % COMPONENT_COLORS.length],
      })),
    };
  }, [stockRows]);

  const [focusedReactorGroup, setFocusedReactorGroup] = useState(null);

  const reactorNodes = useMemo(() => {
    const cx = 170;
    const cy = 170;
    const arcRadius = 106;
    const nodeRadius = 144;

    return BLOOD_GROUPS.map((bg, idx) => {
      const info = groupMap.get(bg);
      const units = Number(info?.total_units || 0);
      const batches = Number(info?.batch_count || 0);
      const ratio = units === 0 ? 0 : Math.max(0.18, units / maxGroupUnits);
      const centerDeg = idx * 45 - 90;
      const startDeg = centerDeg - 17;
      const endDeg = centerDeg + 17;
      const fillEndDeg = startDeg + (endDeg - startDeg) * Math.min(1, ratio);
      const pos = polarPoint(cx, cy, nodeRadius, centerDeg);

      const { key: levelKey, label: levelLabel } = getStockLevel(units);

      return {
        bg,
        units,
        batches,
        level: levelKey,
        levelLabel,
        isLow: levelKey === 'low',
        trackPath: describeArc(cx, cy, arcRadius, startDeg, endDeg),
        fillPath: units > 0 ? describeArc(cx, cy, arcRadius, startDeg, fillEndDeg) : '',
        leftPct: (pos.x / 340) * 100,
        topPct: (pos.y / 340) * 100,
      };
    });
  }, [groupMap, maxGroupUnits]);

  const lowStockCount = useMemo(
    () => reactorNodes.filter((n) => n.isLow).length,
    [reactorNodes]
  );

  const focusedReactorInfo = useMemo(
    () => reactorNodes.find((n) => n.bg === focusedReactorGroup) || null,
    [reactorNodes, focusedReactorGroup]
  );

  const flaggedTests = useMemo(() => {
    return testRows.filter(
      (t) => t.HIV_result === 'Positive' || t.Hepatitis_result === 'Positive' || t.malaria_result === 'Positive'
    );
  }, [testRows]);

  const flaggedDonorIds = useMemo(() => new Set(flaggedTests.map((t) => Number(t.donor_id))), [flaggedTests]);

  const compatibleDonors = useMemo(() => {
    const allowed = new Set(COMPATIBILITY[selectedGroup]?.receive || []);
    return donorRows.filter((d) => allowed.has(d.blood_group));
  }, [donorRows, selectedGroup]);

  const simResult = useMemo(() => {
    const allowed = new Set(COMPATIBILITY[simGroup]?.receive || []);
    const bankMap = new Map(bankRows.map((b) => [Number(b.bank_id), b]));

    const matchingStock = stockRows
      .filter((s) => {
        if (!allowed.has(s.blood_group)) return false;
        if (simComponent !== 'Any' && s.component_type !== simComponent) return false;
        return Number(s.units_available) > 0;
      })
      .map((s) => ({
        ...s,
        bank: bankMap.get(Number(s.bank_id)),
      }))
      .sort((a, b) => Number(b.units_available) - Number(a.units_available));

    const totalMatchedUnits = matchingStock.reduce((sum, s) => sum + Number(s.units_available || 0), 0);

    const matchingDonors = donorRows
      .filter((d) => allowed.has(d.blood_group))
      .map((d) => ({
        ...d,
        quarantined: flaggedDonorIds.has(Number(d.donor_id)),
      }));

    const clearedDonors = matchingDonors.filter((d) => !d.quarantined);
    const quarantinedCount = matchingDonors.length - clearedDonors.length;

    return {
      matchingStock,
      totalMatchedUnits,
      fulfilled: totalMatchedUnits >= Number(simUnits || 0),
      clearedDonors,
      quarantinedCount,
    };
  }, [simGroup, simUnits, simComponent, stockRows, bankRows, donorRows, flaggedDonorIds]);

  const cityNodes = useMemo(() => {
    const normalizeCity = (c) => (c || 'Unknown').replace('_', ' ').trim();
    const map = new Map();
    const ensure = (city) => {
      const key = normalizeCity(city);
      if (!map.has(key)) map.set(key, { city: key, donors: 0, hospitals: 0, banks: 0 });
      return map.get(key);
    };
    donorRows.forEach((d) => { ensure(d.city).donors += 1; });
    hospitalRows.forEach((h) => { ensure(h.city).hospitals += 1; });
    bankRows.forEach((b) => { ensure(b.city).banks += 1; });
    return [...map.values()].sort((a, b) => (b.donors + b.hospitals + b.banks) - (a.donors + a.hospitals + a.banks));
  }, [donorRows, hospitalRows, bankRows]);

  async function handleEmergencyDispatch() {
    const rec = recipientRows.find((r) => String(r.recipient_id) === String(simRecipientId)) || recipientRows[0];
    if (!rec) {
      onToast?.('No recipient found to log request.', 'error');
      return;
    }
    setDispatching(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      await api.createRow('blood_request', {
        recipient_id: rec.recipient_id,
        hospital_id: rec.hospital_id || 1,
        blood_group: simGroup,
        request_date: today,
        priority: 'High',
        request_status: 'Pending',
      });
      onToast?.(`High-priority ${simGroup} request dispatched for ${rec.name}!`);
      await loadDashboard();
      onDataChange?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setDispatching(false);
    }
  }

  if (loading && !data) {
    return <div className="panel">Initializing LifeLine Hub telemetry...</div>;
  }

  if (error) {
    return (
      <div className="panel">
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Telemetry connection error:</strong> {error}
          </div>
        </div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={loadDashboard}>
          <RefreshCw size={16} aria-hidden="true" /> Retry
        </button>
      </div>
    );
  }

  const counts = data?.counts || {};
  const maxBankUnits = Math.max(...(data?.bankStocks || []).map((b) => Number(b.total_units || 0)), 1);

  const clearedDonorCount = Math.max(0, donorRows.length - flaggedDonorIds.size);

  const kpis = [
    {
      label: 'Registered Donors',
      value: counts.totalDonors ?? 0,
      icon: HeartHandshake,
      image: '/kpi/donors.jpg',
      sub: `${clearedDonorCount} Lab Cleared`,
      meter: Math.min(100, Math.max(30, Math.round((clearedDonorCount / Math.max(donorRows.length, 1)) * 100))),
      target: 'donor',
    },
    {
      label: 'Recipients',
      value: counts.totalRecipients ?? 0,
      icon: Users,
      image: '/kpi/recipients.jpg',
      sub: `${counts.totalHospitals ?? hospitalRows.length} Partner Hospitals`,
      meter: Math.min(100, Math.max(28, Number(counts.totalRecipients ?? 0) * 8)),
      target: 'recipient',
    },
    {
      label: 'Available Units',
      value: counts.totalUnits ?? 0,
      icon: Droplets,
      image: '/kpi/units.jpg',
      sub: 'Across 8 Blood Groups',
      meter: Math.min(100, Math.max(35, Math.round((Number(counts.totalUnits ?? 0) / 240) * 100))),
      target: 'blood_stock',
    },
    {
      label: 'Blood Banks',
      value: counts.totalBanks ?? 0,
      icon: Building2,
      image: '/kpi/banks.jpg',
      sub: `${cityNodes.length} Active Cities`,
      meter: Math.min(100, Math.max(36, Number(counts.totalBanks ?? 0) * 9)),
      target: 'blood_bank',
    },
    {
      label: 'Pending Requests',
      value: counts.pendingRequests ?? 0,
      icon: Activity,
      image: '/kpi/requests.jpg',
      alertDot: Number(counts.pendingRequests ?? 0) > 0,
      sub: Number(counts.pendingRequests ?? 0) > 0 ? 'Alert Queue Active' : 'Queue Clear',
      meter: Math.min(100, Math.max(22, Number(counts.pendingRequests ?? 0) * 14)),
      target: 'blood_request',
    },
    {
      label: 'Scheduled Visits',
      value: counts.scheduledAppointments ?? 0,
      icon: CalendarClock,
      image: '/kpi/visits.jpg',
      sub: 'Upcoming Checkups',
      meter: Math.min(100, Math.max(26, Number(counts.scheduledAppointments ?? 0) * 11)),
      target: 'appointment',
    },
  ];

  let cumulativeOffset = 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  function renderModuleContent(modId) {
    if (modId === 'dispatch') {
      return (
        <section className="panel hud-panel" aria-labelledby="dispatch-heading">
          <div className="panel-header">
            <div>
              <h3 id="dispatch-heading" className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Zap size={18} color="#38bdf8" aria-hidden="true" />
                <span>Emergency Blood Dispatch &amp; Cross-Match Simulator</span>
              </h3>
              <p className="panel-subtitle">
                Trace compatible stock batches, lab safety clearance, and eligible donors in real time
              </p>
            </div>
            <span className={`pill ${simResult.fulfilled ? 'pill-green' : 'pill-amber'}`}>
              {simResult.fulfilled
                ? `READY: ${simResult.totalMatchedUnits} units available`
                : `SHORTAGE: ${simResult.totalMatchedUnits}/${simUnits} units`}
            </span>
          </div>

          <div className="dispatch-controls">
            <div className="field">
              <label htmlFor="sim-bg">Needed Blood Group</label>
              <select id="sim-bg" value={simGroup} onChange={(e) => setSimGroup(e.target.value)}>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="sim-comp">Component</label>
              <select id="sim-comp" value={simComponent} onChange={(e) => setSimComponent(e.target.value)}>
                <option value="Any">Any Component</option>
                <option value="Whole Blood">Whole Blood</option>
                <option value="Plasma">Plasma</option>
                <option value="Platelets">Platelets</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="sim-units">Units Required</label>
              <input
                id="sim-units"
                type="number"
                min={1}
                max={200}
                value={simUnits}
                onChange={(e) => setSimUnits(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sim-rec">Recipient</label>
              <select id="sim-rec" value={simRecipientId} onChange={(e) => setSimRecipientId(e.target.value)}>
                {recipientRows.map((r) => (
                  <option key={r.recipient_id} value={r.recipient_id}>
                    #{r.recipient_id} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={dispatching}
              onClick={handleEmergencyDispatch}
            >
              <Send size={15} aria-hidden="true" />
              <span>{dispatching ? 'Dispatching...' : 'Dispatch Urgent Request'}</span>
            </button>
          </div>

          <div className="dispatch-grid">
            <div className="dispatch-stage">
              <div className="dispatch-stage-head">
                <span>1. Compatible Stock Batches</span>
                <span>{simResult.matchingStock.length} found</span>
              </div>
              {simResult.matchingStock.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                  No matching batches for this component/group.
                </p>
              ) : (
                simResult.matchingStock.map((s) => (
                  <div key={s.stock_id} className="dispatch-match-row">
                    <div>
                      <strong>{s.bank?.bank_name || `Bank #${s.bank_id}`}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {s.component_type} • Exp <span className="mono">{s.expiry_date}</span>
                      </div>
                    </div>
                    <span className="pill pill-blood">
                      {s.blood_group} ({s.units_available}u)
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="dispatch-stage">
              <div className="dispatch-stage-head">
                <span>2. Lab Safety Gate</span>
                <span>{simResult.quarantinedCount} quarantined</span>
              </div>
              <div className="dispatch-match-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={16} color="#34d399" aria-hidden="true" />
                  <span>Cleared Compatible Donors</span>
                </span>
                <span className="pill pill-green">{simResult.clearedDonors.length}</span>
              </div>
              <div className="dispatch-match-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldAlert size={16} color="#fca5a5" aria-hidden="true" />
                  <span>Excluded (Positive Screening)</span>
                </span>
                <span className="pill pill-red">{simResult.quarantinedCount}</span>
              </div>
              <div className="dispatch-match-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={16} color="#38bdf8" aria-hidden="true" />
                  <span>Allowed Donor Groups</span>
                </span>
                <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {COMPATIBILITY[simGroup].receive.join(', ')}
                </span>
              </div>
            </div>

            <div className="dispatch-stage">
              <div className="dispatch-stage-head">
                <span>3. Ready-to-Call Donors</span>
                <span>{simResult.clearedDonors.length} cleared</span>
              </div>
              {simResult.clearedDonors.map((d) => (
                <div key={d.donor_id} className="dispatch-match-row">
                  <div>
                    <strong>{d.name}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {d.city} • <span className="mono">{d.phone}</span>
                    </div>
                  </div>
                  <span className="pill pill-green">{d.blood_group}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (modId === 'vials') {
      return (
        <>
          <section className="panel" aria-labelledby="blood-vials-heading">
            <div className="panel-header">
              <div>
                <h3 id="blood-vials-heading" className="panel-title">
                  Interactive Blood Vials &amp; ABO/Rh Compatibility Matrix
                </h3>
                <p className="panel-subtitle">
                  Click any blood group capsule to inspect compatibility rules and matching eligible donors
                </p>
              </div>
              <span className="pill pill-blood">Selected: {selectedGroup}</span>
            </div>

            <div className="vial-grid">
              {BLOOD_GROUPS.map((bg, idx) => {
                const info = groupMap.get(bg);
                const units = Number(info?.total_units || 0);
                const fillPct = units === 0 ? 0 : Math.max(18, Math.round((units / maxGroupUnits) * 84));
                const isSelected = selectedGroup === bg;

                return (
                  <button
                    key={bg}
                    type="button"
                    className="blood-vial"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedGroup(bg)}
                  >
                    <div
                      className="vial-liquid"
                      style={{ height: `${fillPct}%`, '--wave-delay': `${idx * -0.55}s` }}
                      aria-hidden="true"
                    >
                      <svg className="vial-wave vial-wave-back" viewBox="0 0 240 20" preserveAspectRatio="none">
                        <path d="M0,10 Q30,2 60,10 T120,10 Q150,2 180,10 T240,10 L240,20 L0,20 Z" />
                      </svg>
                      <svg className="vial-wave vial-wave-front" viewBox="0 0 240 20" preserveAspectRatio="none">
                        <path
                          className="wave-fill"
                          d="M0,11 Q30,3 60,11 T120,11 Q150,3 180,11 T240,11 L240,20 L0,20 Z"
                        />
                        <path
                          className="wave-crest"
                          d="M0,11 Q30,3 60,11 T120,11 Q150,3 180,11 T240,11"
                        />
                      </svg>
                      <span className="vial-bubble b1" />
                      <span className="vial-bubble b2" />
                      <span className="vial-bubble b3" />
                    </div>
                    <div className="vial-content">
                      <div className="vial-group">{bg}</div>
                      <div className="vial-units">{units} units</div>
                      <div className="vial-meta">{info?.batch_count || 0} batch(es)</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="compat-box">
              <div>
                <div className="compat-label">{selectedGroup} Can Receive From</div>
                <div className="pill-row">
                  {COMPATIBILITY[selectedGroup].receive.map((bg) => (
                    <span key={bg} className="pill pill-green">{bg}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="compat-label">{selectedGroup} Can Donate To</div>
                <div className="pill-row">
                  {COMPATIBILITY[selectedGroup].donate.map((bg) => (
                    <span key={bg} className="pill pill-blue">{bg}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="compat-label">Matching Donors Found ({compatibleDonors.length})</div>
                <div className="pill-row">
                  {compatibleDonors.map((d) => (
                    <span key={d.donor_id} className="pill pill-blood">
                      {d.name} ({d.blood_group})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="compatible-donors-heading">
            <div className="panel-header">
              <div>
                <h3 id="compatible-donors-heading" className="panel-title">
                  Eligible Donors for {selectedGroup}
                </h3>
                <p className="panel-subtitle">Direct contact list filtered by compatibility rules</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('donor')}>
                Full Donor Registry
              </button>
            </div>
            <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="compatible-donors-heading">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Name</th>
                    <th scope="col">Blood Group</th>
                    <th scope="col">City</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Email</th>
                  </tr>
                </thead>
                <tbody>
                  {compatibleDonors.map((d) => (
                    <tr key={d.donor_id}>
                      <td className="mono">#{d.donor_id}</td>
                      <td>{d.name}</td>
                      <td><span className="pill pill-blood">{d.blood_group}</span></td>
                      <td>{d.city}</td>
                      <td className="mono">{d.phone}</td>
                      <td>{d.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      );
    }

    if (modId === 'network') {
      return (
        <>
          <section className="panel" aria-labelledby="city-network-heading">
            <div className="panel-header">
              <div>
                <h3 id="city-network-heading" className="panel-title">Regional City Network Hub</h3>
                <p className="panel-subtitle">
                  Live geographical footprint across Donors, Partner Hospitals, and Blood Banks
                </p>
              </div>
              <span className="pill pill-blue">{cityNodes.length} active cities</span>
            </div>
            <div className="city-grid">
              {cityNodes.slice(0, 8).map((node) => (
                <div key={node.city} className="city-node">
                  <div className="city-node-name">
                    <span>{node.city}</span>
                    <MapPin size={15} color="#38bdf8" aria-hidden="true" />
                  </div>
                  <div className="city-metrics">
                    <span className="pill pill-blood">{node.donors} Donor(s)</span>
                    <span className="pill pill-blue">{node.hospitals} Hosp</span>
                    <span className="pill pill-green">{node.banks} Bank</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel" aria-labelledby="bank-stock-heading">
            <div className="panel-header">
              <div>
                <h3 id="bank-stock-heading" className="panel-title">Blood Bank Capacity Telemetry</h3>
                <p className="panel-subtitle">Total available units per blood bank</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_bank')}>
                Manage Banks
              </button>
            </div>
            <div className="bar-list">
              {(data?.bankStocks || []).map((bank) => {
                const pct = Math.round((Number(bank.total_units || 0) / maxBankUnits) * 100);
                return (
                  <div key={bank.bank_id}>
                    <div className="bar-row-top">
                      <span>
                        {bank.bank_name} <span style={{ color: 'var(--text-muted)' }}>({bank.city})</span>
                      </span>
                      <strong className="mono">{bank.total_units} units</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      );
    }

    if (modId === 'alerts') {
      return (
        <>
          <div className="two-col">
            <section className="panel" aria-labelledby="component-donut-heading">
              <div className="panel-header">
                <div>
                  <h3 id="component-donut-heading" className="panel-title">Blood Component Mix</h3>
                  <p className="panel-subtitle">Distribution across Whole Blood, Plasma &amp; Platelets</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_stock')}>
                  Stock Table
                </button>
              </div>
              <div className="donut-wrap">
                <svg width="144" height="144" viewBox="0 0 144 144" role="img" aria-label="Blood component distribution chart">
                  <circle cx="72" cy="72" r={radius} fill="none" stroke="var(--ring-track)" strokeWidth="18" />
                  {componentBreakdown.items.map((item) => {
                    const segLen = (item.units / componentBreakdown.total) * circumference;
                    const dashArray = `${segLen} ${circumference - segLen}`;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += segLen;
                    return (
                      <circle
                        key={item.name}
                        cx="72"
                        cy="72"
                        r={radius}
                        fill="none"
                        stroke={item.color}
                        strokeWidth="18"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 72 72)"
                      />
                    );
                  })}
                  <text x="72" y="68" textAnchor="middle" fill="var(--text)" fontSize="18" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {counts.totalUnits ?? 0}
                  </text>
                  <text x="72" y="86" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="Inter, sans-serif">
                    TOTAL UNITS
                  </text>
                </svg>

                <div className="donut-legend">
                  {componentBreakdown.items.map((item) => (
                    <div key={item.name} className="legend-item">
                      <span className="legend-left">
                        <span className="legend-swatch" style={{ background: item.color }} aria-hidden="true" />
                        <span>{item.name}</span>
                      </span>
                      <strong className="mono">{item.units} units</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="panel" aria-labelledby="alert-radar-heading">
              <div className="panel-header">
                <div>
                  <h3 id="alert-radar-heading" className="panel-title">Clinical Alert Radar</h3>
                  <p className="panel-subtitle">Flagged lab screenings &amp; high-priority requests</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_test')}>
                  Lab Tests
                </button>
              </div>
              <div className="radar-list">
                {flaggedTests.map((t) => {
                  const reasons = [
                    t.HIV_result === 'Positive' && 'HIV+',
                    t.Hepatitis_result === 'Positive' && 'Hepatitis+',
                    t.malaria_result === 'Positive' && 'Malaria+',
                  ]
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <div key={t.test_id} className="radar-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <ShieldAlert size={16} color="#fca5a5" aria-hidden="true" />
                        <span>
                          Test <strong className="mono">#{t.test_id}</strong> (Donor #{t.donor_id}, {t.blood_group})
                        </span>
                      </div>
                      <span className="pill pill-red">{reasons}</span>
                    </div>
                  );
                })}
                {(data?.recentRequests || [])
                  .filter((r) => r.priority === 'High' && r.request_status === 'Pending')
                  .map((req) => (
                    <div key={`req-${req.request_id}`} className="radar-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <AlertTriangle size={16} color="#fbbf24" aria-hidden="true" />
                        <span>
                          Urgent Request <strong className="mono">#{req.request_id}</strong> — {req.recipient_name || 'Recipient'}
                        </span>
                      </div>
                      <span className="pill pill-amber">{req.blood_group} High</span>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          <section className="panel" aria-labelledby="appointments-heading">
            <div className="panel-header">
              <div>
                <h3 id="appointments-heading" className="panel-title">Appointments Schedule</h3>
                <p className="panel-subtitle">Upcoming donor visits &amp; health checkups</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('appointment')}>
                Manage Appointments
              </button>
            </div>
            <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="appointments-heading">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Donor</th>
                    <th scope="col">Purpose</th>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.upcomingAppointments || []).map((apt) => (
                    <tr key={apt.appointment_id}>
                      <td>{apt.donor_name || '—'}</td>
                      <td>{apt.purpose}</td>
                      <td className="mono">{apt.appointment_date} {apt.appointment_time}</td>
                      <td>
                        <span
                          className={`pill ${
                            apt.appointment_status === 'Completed'
                              ? 'pill-green'
                              : apt.appointment_status === 'Cancelled'
                              ? 'pill-red'
                              : 'pill-blue'
                          }`}
                        >
                          {apt.appointment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      );
    }

    return null;
  }

  const commandModules = [
    {
      id: 'vials',
      code: '01 // MATRIX',
      title: 'Blood Vials & Match',
      desc: 'Live 8-group capsules & compatibility',
      badge: `${counts.totalUnits ?? 0}u Stock`,
      tone: 'crimson',
      icon: Droplets,
    },
    {
      id: 'dispatch',
      code: '02 // SIMULATOR',
      title: 'Emergency Dispatch',
      desc: 'Cross-match stock & urgent routing',
      badge: `${counts.pendingRequests ?? 0} Pending`,
      tone: 'cyan',
      icon: Zap,
    },
    {
      id: 'network',
      code: '03 // GEO-HUB',
      title: 'City Network',
      desc: 'Cities, hospitals & bank capacity',
      badge: `${cityNodes.length} Cities`,
      tone: 'emerald',
      icon: MapPin,
    },
    {
      id: 'alerts',
      code: '04 // SCREENING',
      title: 'Lab Alerts & Mix',
      desc: 'Positive tests, components & visits',
      badge: `${flaggedTests.length} Flagged`,
      tone: 'violet',
      icon: ShieldAlert,
    },
  ];

  const openModuleIndex = commandModules.findIndex((m) => m.id === openModule);
  const activeModuleMeta = commandModules.find((m) => m.id === (openModule || renderedModule));

  // Dashboard Overview with Unified Segmented Command Console & Animated Drawer
  return (
    <>
      <section className="hero-banner" aria-label="Blood Bank Command Overview">
        <div>
          <div className="hero-eyebrow">
            <span className="pulse-dot" aria-hidden="true" />
            <span>LifeLine Hub Live Bio-Telemetry</span>
          </div>
          <h3>Real-Time Blood Inventory &amp; Donor Network</h3>
          <p>
            Quick overview across {counts.totalBanks ?? 0} blood banks, {counts.totalHospitals ?? 0} partner
            hospitals, and {counts.totalUnits ?? 0} active units. Launch any of the 4 tactical telemetry modules
            directly below or manage tables from the sidebar.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={loadDashboard}>
              <RefreshCw size={16} aria-hidden="true" /> Sync Telemetry
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('blood_stock')}>
              <Droplets size={16} aria-hidden="true" /> Blood Stock Table
            </button>
          </div>
        </div>

        {/* Live 8-Group Clinical Telemetry Reactor + Beating Core */}
        <div className="reactor-card">
          <div className="reactor-card-head">
            <span className="mono">SYS // 8-GROUP BLOOD REACTOR</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ minHeight: '30px', padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
              onClick={() => setPulseAnimated((v) => !v)}
            >
              {effectsActive && pulseAnimated ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
              <span>{effectsActive && pulseAnimated ? 'Pause' : 'Resume'}</span>
            </button>
          </div>

          <div className={`reactor-stage ${effectsActive && pulseAnimated ? 'live' : 'paused'}`}>
            <svg
              className="reactor-svg"
              viewBox="0 0 340 340"
              role="img"
              aria-label="Live 8-group blood inventory reactor"
            >
              {/* Rotating Outer Calibration Ring */}
              <circle
                cx="170"
                cy="170"
                r="88"
                className="reactor-orbit-ring"
              />
              <circle
                cx="170"
                cy="170"
                r="122"
                className="reactor-orbit-outer"
              />

              {/* 8 Live Blood Group Gauge Segments */}
              {reactorNodes.map((node) => {
                const isActive = focusedReactorGroup === node.bg;
                return (
                  <g key={node.bg}>
                    <path d={node.trackPath} className="reactor-seg-track" />
                    {node.fillPath && (
                      <path
                        d={node.fillPath}
                        className={`reactor-seg-fill ${node.level} ${isActive ? 'active' : ''}`}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Interactive Blood Group Nodes around Reactor */}
            {reactorNodes.map((node) => {
              const isActive = focusedReactorGroup === node.bg;
              return (
                <button
                  key={node.bg}
                  type="button"
                  className={`reactor-node ${node.level} ${isActive ? 'active' : ''}`}
                  style={{ left: `${node.leftPct}%`, top: `${node.topPct}%` }}
                  aria-label={`${node.bg}: ${node.units} units, ${node.levelLabel}`}
                  onMouseEnter={() => setFocusedReactorGroup(node.bg)}
                  onMouseLeave={() => setFocusedReactorGroup(null)}
                  onFocus={() => setFocusedReactorGroup(node.bg)}
                  onBlur={() => setFocusedReactorGroup(null)}
                  onClick={() => {
                    setSelectedGroup(node.bg);
                    setFocusedReactorGroup((prev) => (prev === node.bg ? null : node.bg));
                  }}
                >
                  <span className="reactor-node-bg">{node.bg}</span>
                  <span className="reactor-node-u mono">{node.units}u</span>
                </button>
              );
            })}

            {/* Center Beating Blood Core + Live ECG */}
            <div className="reactor-core">
              <div className="reactor-core-pulse" aria-hidden="true" />
              <div className="reactor-core-ecg" aria-hidden="true">
                <svg viewBox="0 0 120 30" preserveAspectRatio="none">
                  <path
                    className={`ecg-line ${effectsActive && pulseAnimated ? 'animated' : ''}`}
                    d="M0,16 L24,16 L32,6 L39,25 L46,3 L53,27 L60,16 L84,16 L91,11 L98,16 L120,16"
                  />
                </svg>
              </div>
              <div className="reactor-core-value mono">
                {focusedReactorInfo ? focusedReactorInfo.units : counts.totalUnits ?? 0}
              </div>
              <div className="reactor-core-label mono">
                {focusedReactorInfo ? `${focusedReactorInfo.bg} UNITS` : 'LIVE UNITS'}
              </div>
              <span
                className={`reactor-core-status mono ${
                  focusedReactorInfo
                    ? focusedReactorInfo.level
                    : lowStockCount > 0
                    ? 'low'
                    : 'high'
                }`}
              >
                {focusedReactorInfo
                  ? focusedReactorInfo.levelLabel.toUpperCase()
                  : lowStockCount > 0
                  ? `${lowStockCount} LOW ALERT`
                  : 'ALL NOMINAL'}
              </span>
            </div>
          </div>

          <div className="reactor-legend mono" aria-label="Stock status indicators">
            <span className="reactor-legend-item low">
              <span className="reactor-legend-dot" aria-hidden="true" />
              <span>Low Stock</span>
            </span>
            <span className="reactor-legend-item normal">
              <span className="reactor-legend-dot" aria-hidden="true" />
              <span>Normal Stock</span>
            </span>
            <span className="reactor-legend-item high">
              <span className="reactor-legend-dot" aria-hidden="true" />
              <span>High Stock</span>
            </span>
          </div>

          <div className="reactor-card-foot mono">
            <span>
              {focusedReactorInfo
                ? `${focusedReactorInfo.bg}: ${focusedReactorInfo.batches} BATCH(ES)`
                : `SCREENED TESTS: ${testRows.length}`}
            </span>
            <span style={{ color: lowStockCount > 0 ? '#fda4af' : 'var(--emerald)' }}>
              {lowStockCount > 0 ? `LOW ALERT: ${lowStockCount} GRP` : 'ALL STOCK NOMINAL'}
            </span>
          </div>
        </div>
      </section>

      {/* Unified Segmented Command Console + Animated 3D Drawer */}
      <section className="cmd-dock-wrap" aria-label="Clinical Telemetry Modules">
        <div
          className={`cmd-rail ${openModule ? 'has-active' : ''} ${
            activeModuleMeta ? `tone-${activeModuleMeta.tone}` : ''
          }`}
        >
          <div
            className="cmd-rail-track"
            role="tablist"
            aria-label="Command modules"
            style={{ '--active-idx': openModuleIndex >= 0 ? openModuleIndex : 0 }}
          >
            <div
              className={`cmd-rail-slider ${openModuleIndex >= 0 ? 'visible' : 'hidden'}`}
              aria-hidden="true"
            />
            {commandModules.map((mod) => {
              const ModIcon = mod.icon;
              const isOpen = openModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={isOpen}
                  aria-expanded={isOpen}
                  className={`cmd-seg-btn tone-${mod.tone} ${isOpen ? 'active' : ''}`}
                  onClick={() => toggleCommandModule(mod.id)}
                >
                  <span className="cmd-seg-icon" aria-hidden="true">
                    <ModIcon size={17} />
                  </span>
                  <span className="cmd-seg-meta">
                    <span className="cmd-seg-title">{mod.title}</span>
                    <span className="cmd-seg-badge mono">{mod.badge}</span>
                  </span>
                  <ChevronDown size={15} className="cmd-seg-chevron" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div
          ref={drawerRef}
          className={`cmd-drawer-shell ${openModule ? 'open' : 'closed'} ${
            activeModuleMeta ? `tone-${activeModuleMeta.tone}` : ''
          }`}
          aria-hidden={!openModule}
        >
          <div className="cmd-drawer-clip">
            {renderedModule && (
              <div className="cmd-drawer-frame">
                <div className="cmd-scan-beam" aria-hidden="true" />
                <div className="cmd-drawer-bar">
                  <span className="cmd-drawer-title mono">
                    <span className="pulse-dot" aria-hidden="true" />
                    <span>
                      {activeModuleMeta?.code} — {activeModuleMeta?.title.toUpperCase()}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm cmd-drawer-close"
                    onClick={() => toggleCommandModule(openModule || renderedModule)}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Close</span>
                  </button>
                </div>
                <div key={renderedModule} className="cmd-drawer-stage">
                  {renderModuleContent(renderedModule)}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="kpi-grid kpi-grid-6">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              className="kpi-card kpi-telemetry kpi-with-art"
              style={{ '--kpi-delay': `${idx * 65}ms` }}
              onClick={() => onNavigate(item.target)}
            >
              <div className="kpi-art" aria-hidden="true">
                <img className="kpi-art-img" src={item.image} alt="" loading="lazy" />
                <span className="kpi-art-scrim" />
              </div>
              <span className="kpi-aura" aria-hidden="true" />
              <div className="kpi-head-row">
                <div>
                  <div className="kpi-label">{item.label}</div>
                  <div className="kpi-value">
                    <KpiCountValue target={item.value} animated={effectsActive} />
                  </div>
                </div>
                <span className="kpi-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
              </div>

              <div className="kpi-meter-track" aria-hidden="true">
                <div className="kpi-meter-fill" style={{ width: `${item.meter}%` }} />
              </div>

              <div className="kpi-foot-row">
                <span className="kpi-sub mono">
                  {item.alertDot && <span className="kpi-alert-dot" aria-hidden="true" />}
                  <span>{item.sub}</span>
                </span>
                <span className="kpi-cta mono">
                  <span>Open</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="two-col">
        <section className="panel" aria-labelledby="recent-requests-heading">
          <div className="panel-header">
            <div>
              <h3 id="recent-requests-heading" className="panel-title">Recent Blood Requests</h3>
              <p className="panel-subtitle">Latest hospital &amp; recipient requests</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_request')}>
              View All
            </button>
          </div>
          <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="recent-requests-heading">
            <table className="data-table" style={{ minInlineSize: '460px' }}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Recipient</th>
                  <th scope="col">Group</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentRequests || []).map((req) => (
                  <tr key={req.request_id}>
                    <td className="mono">#{req.request_id}</td>
                    <td>{req.recipient_name || '—'}</td>
                    <td><span className="pill pill-blood">{req.blood_group}</span></td>
                    <td>
                      <span className={`pill ${req.priority === 'High' ? 'pill-red' : 'pill-blue'}`}>
                        {req.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${req.request_status === 'Done' ? 'pill-green' : 'pill-amber'}`}>
                        {req.request_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="recent-donations-heading">
          <div className="panel-header">
            <div>
              <h3 id="recent-donations-heading" className="panel-title">Recent Donations</h3>
              <p className="panel-subtitle">Latest entries from <code>blood_donation</code></p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_donation')}>
              View All
            </button>
          </div>
          <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="recent-donations-heading">
            <table className="data-table" style={{ minInlineSize: '460px' }}>
              <thead>
                <tr>
                  <th scope="col">Donor</th>
                  <th scope="col">Group</th>
                  <th scope="col">Qty</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentDonations || []).map((don) => (
                  <tr key={don.donation_id}>
                    <td>{don.donor_name || `Donor #${don.donation_id}`}</td>
                    <td><span className="pill pill-blood">{don.blood_group}</span></td>
                    <td className="mono">{don.quantity} ml</td>
                    <td className="mono">{don.donation_date}</td>
                    <td>
                      <span className={`pill ${don.donation_status === 'done' ? 'pill-green' : 'pill-amber'}`}>
                        {don.donation_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
