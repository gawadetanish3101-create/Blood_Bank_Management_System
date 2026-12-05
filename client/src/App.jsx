import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Hospital,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Stethoscope,
  Terminal,
  UserCog,
  Users,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import DataTableView from './components/DataTableView';
import ProceduresView from './components/ProceduresView';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'procedures', label: 'Stored Procedures', icon: Terminal },
    ],
  },
  {
    title: 'Core Entities',
    items: [
      { id: 'donor', label: 'Donors', icon: HeartHandshake },
      { id: 'recipient', label: 'Recipients', icon: Users },
      { id: 'hospital', label: 'Hospitals', icon: Hospital },
      { id: 'blood_bank', label: 'Blood Banks', icon: Building2 },
    ],
  },
  {
    title: 'Inventory & Flow',
    items: [
      { id: 'blood_stock', label: 'Blood Stock', icon: Droplets },
      { id: 'blood_donation', label: 'Blood Donations', icon: Activity },
      { id: 'blood_request', label: 'Blood Requests', icon: Database },
      { id: 'blood_transaction', label: 'Transactions', icon: Activity },
    ],
  },
  {
    title: 'Clinical & Operations',
    items: [
      { id: 'blood_test', label: 'Blood Tests', icon: FlaskConical },
      { id: 'appointment', label: 'Appointments', icon: CalendarClock },
      { id: 'doctor', label: 'Doctors', icon: Stethoscope },
      { id: 'staff', label: 'Staff', icon: UserCog },
    ],
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [meta, setMeta] = useState({});
  const [health, setHealth] = useState({ checked: false, mode: 'live', database: '' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsubscribe = api.subscribeMode((mode) => {
      setHealth((prev) => ({ ...prev, checked: true, mode }));
    });

    api.getHealth().then((res) => {
      setHealth({ checked: true, mode: res.mode, database: res.database });
    });

    api.getMeta().then(setMeta).catch(() => {});
    return unsubscribe;
  }, []);

  const currentTitle =
    activeTab === 'dashboard'
      ? 'Overview Dashboard'
      : activeTab === 'procedures'
      ? 'Stored Procedures Explorer'
      : meta[activeTab]?.label || activeTab;

  function navigateTo(tab) {
    setActiveTab(tab);
    setSidebarOpen(false);
  }

  function handleResetDemo() {
    api.resetDemoData();
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Droplets size={22} />
          </div>
          <div>
            <h1>BloodBank MS</h1>
            <p>MySQL + React Portal</p>
          </div>
        </div>

        <nav>
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="nav-section-title">{group.title}</div>
              <ul className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = activeTab === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="nav-btn"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => navigateTo(item.id)}
                      >
                        <Icon size={17} aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              aria-label="Toggle navigation menu"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <h2>{currentTitle}</h2>
          </div>

          {health.checked && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div className={`db-badge ${health.mode === 'live' ? 'ok' : 'err'}`} style={health.mode === 'demo' ? { background: 'var(--blue-soft)', color: 'var(--blue)' } : undefined}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>
                  {health.mode === 'live'
                    ? `MySQL Connected (${health.database || 'Blood_Bank_Management_System'})`
                    : 'Frontend Preview Mode (SQL Sample Data)'}
                </span>
              </div>
              {health.mode === 'demo' && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetDemo}
                  title="Restore initial SQL sample records"
                >
                  <RotateCcw size={14} aria-hidden="true" /> Reset Demo Data
                </button>
              )}
            </div>
          )}
        </header>

        <main className="page-body">
          {activeTab === 'dashboard' ? (
            <DashboardView key={`dash-${refreshKey}`} onNavigate={navigateTo} />
          ) : activeTab === 'procedures' ? (
            <ProceduresView key={`proc-${refreshKey}`} />
          ) : meta[activeTab] ? (
            <DataTableView key={`${activeTab}-${refreshKey}`} tableName={activeTab} config={meta[activeTab]} />
          ) : (
            <div className="panel">Loading table configuration...</div>
          )}
        </main>
      </div>
    </div>
  );
}
