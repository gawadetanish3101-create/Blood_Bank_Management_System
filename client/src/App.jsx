import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Home,
  Hospital,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  UserCheck,
  UserCog,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import DataTableView from './components/DataTableView';
import HomeView from './components/HomeView';
import LoginView from './components/LoginView';
import SplashIntro from './components/SplashIntro';

const DASHBOARD_SUB_ITEMS = [
  { id: 'vials', label: 'Blood Vials & Match', icon: Droplets },
  { id: 'dispatch', label: 'Emergency Dispatch', icon: Zap },
  { id: 'network', label: 'City Network', icon: MapPin },
  { id: 'alerts', label: 'Lab Alerts & Mix', icon: ShieldAlert },
];

const NAV_GROUPS = [
  {
    title: 'Command',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, hasSub: true },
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

const TABLE_IDS = [
  'donor',
  'recipient',
  'hospital',
  'blood_bank',
  'blood_stock',
  'blood_donation',
  'blood_request',
  'blood_transaction',
  'blood_test',
  'appointment',
  'doctor',
  'staff',
];

const AUTH_STORAGE_KEY = 'lifeline_auth_session';
const FX_STORAGE_KEY = 'lifeline_fx_enabled';
const THEME_STORAGE_KEY = 'lifeline_theme_v1';
const SPLASH_SESSION_KEY = 'lifeline_splash_seen_v1';
const DASHBOARD_SUB_IDS = ['vials', 'dispatch', 'network', 'alerts'];
const VALID_TABS = new Set(['home', 'login', 'dashboard', ...DASHBOARD_SUB_IDS, ...TABLE_IDS]);

function readTabFromHash() {
  try {
    const raw = window.location.hash.replace(/^#/, '').trim();
    return VALID_TABS.has(raw) ? raw : 'home';
  } catch {
    return 'home';
  }
}

function shouldShowInitialSplash() {
  if (loadSavedUser()) return false;
  try {
    return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

const THEME_OPTIONS = [
  { id: 'obsidian', label: 'Obsidian', swatch: 'obsidian' },
  { id: 'velvet', label: 'Velvet Crimson', swatch: 'velvet' },
  { id: 'blush', label: 'Rose Blush', swatch: 'blush' },
];

function loadFxPreference() {
  try {
    return localStorage.getItem(FX_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function loadThemePreference() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    const saved = THEME_OPTIONS.some((t) => t.id === raw) ? raw : 'obsidian';
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  } catch {
    return 'obsidian';
  }
}

function loadSavedUser() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadSavedUser);
  const userRef = useRef(user);
  userRef.current = user;
  const [activeTab, setActiveTab] = useState(() => {
    const hashTab = readTabFromHash();
    if (!loadSavedUser()) {
      return hashTab === 'home' ? 'home' : 'login';
    }
    return hashTab === 'login' ? 'home' : hashTab;
  });
  const [pendingTab, setPendingTab] = useState(() => {
    if (loadSavedUser()) return null;
    const hashTab = readTabFromHash();
    return hashTab !== 'home' && hashTab !== 'login' ? hashTab : null;
  });
  const [meta, setMeta] = useState({});
  const [tableCounts, setTableCounts] = useState({});
  const [health, setHealth] = useState({ checked: false, mode: 'live', database: '' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(() =>
    Boolean(loadSavedUser()) && ['dashboard', ...DASHBOARD_SUB_IDS].includes(readTabFromHash())
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [showSplash, setShowSplash] = useState(shouldShowInitialSplash);
  const [effectsActive, setEffectsActive] = useState(loadFxPreference);
  const [theme, setTheme] = useState(loadThemePreference);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeDropdownRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!themeMenuOpen) return undefined;
    function handleOutside(e) {
      if (themeDropdownRef.current && !themeDropdownRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    }
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [themeMenuOpen]);

  function handleThemeChange(nextTheme) {
    setTheme(nextTheme);
    setThemeMenuOpen(false);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // ignore storage errors
    }
    const label = THEME_OPTIONS.find((t) => t.id === nextTheme)?.label || nextTheme;
    showToast(`Theme: ${label}`);
  }

  function markSplashDone() {
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  }

  function toggleEffects() {
    setEffectsActive((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FX_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      showToast(next ? 'Animations enabled' : 'Animations paused (Calm Mode)');
      return next;
    });
  }

  function showToast(message, type = 'success') {
    setToast({ message, type, id: Date.now() });
  }

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refreshCounts() {
    const pairs = await Promise.all(
      TABLE_IDS.map(async (t) => {
        try {
          const rows = await api.getTableRows(t);
          return [t, rows.length];
        } catch {
          return [t, null];
        }
      })
    );
    setTableCounts(Object.fromEntries(pairs));
  }

  useEffect(() => {
    const unsubscribe = api.subscribeMode((mode) => {
      setHealth((prev) => ({ ...prev, checked: true, mode }));
    });

    api.getHealth().then((res) => {
      setHealth({ checked: true, mode: res.mode, database: res.database });
    });

    api.getMeta().then(setMeta).catch(() => {});
    refreshCounts();
    return unsubscribe;
  }, []);

  useEffect(() => {
    function handleHashChange() {
      const next = readTabFromHash();
      const signedInUser = userRef.current;
      if (!signedInUser && next !== 'home') {
        if (next !== 'login') setPendingTab(next);
        setActiveTab('login');
        setDashboardMenuOpen(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      if (signedInUser && next === 'login') {
        window.history.replaceState(null, '', '#dashboard');
        setActiveTab('dashboard');
        setDashboardMenuOpen(true);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      setActiveTab(next);
      setDashboardMenuOpen(['dashboard', ...DASHBOARD_SUB_IDS].includes(next));
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const effectiveTab =
    user && activeTab === 'login'
      ? 'dashboard'
      : !user && activeTab !== 'home'
      ? 'login'
      : activeTab;

  const DASHBOARD_TITLES = {
    dashboard: 'LifeLine Hub Command Center',
    vials: 'Blood Vials & Compatibility Matrix',
    dispatch: 'Emergency Blood Dispatch Simulator',
    network: 'Regional City Network & Bank Capacity',
    alerts: 'Lab Alerts, Component Mix & Schedule',
  };

  const currentTitle =
    effectiveTab === 'home'
      ? 'LifeLine Hub // Blood Bank Network'
      : DASHBOARD_TITLES[effectiveTab] || meta[effectiveTab]?.label || effectiveTab;

  function navigateTo(tab) {
    if (!userRef.current && tab !== 'home') {
      if (tab !== 'login') {
        setPendingTab(tab);
        const targetName = DASHBOARD_TITLES[tab] || meta[tab]?.label || tab;
        showToast(`Sign in to open ${targetName}.`);
      }
      setActiveTab('login');
      if (window.location.hash !== '#login') {
        window.location.hash = '#login';
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const nextTab = userRef.current && tab === 'login' ? 'dashboard' : tab;
    if (nextTab === 'dashboard') {
      if (effectiveTab === 'dashboard') {
        setDashboardMenuOpen((v) => !v);
      } else {
        setDashboardMenuOpen(true);
      }
    } else if (DASHBOARD_SUB_IDS.includes(nextTab)) {
      setDashboardMenuOpen(true);
    } else {
      setDashboardMenuOpen(false);
    }
    setActiveTab(nextTab);
    if (window.location.hash !== `#${nextTab}`) {
      window.location.hash = `#${nextTab}`;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (window.innerWidth <= 920) {
      setSidebarOpen(false);
    }
  }

  function handleLogin(session) {
    const destination = pendingTab || 'dashboard';
    userRef.current = session;
    setUser(session);
    setPendingTab(null);
    setActiveTab(destination);
    setSidebarOpen(false);
    setDashboardMenuOpen(['dashboard', ...DASHBOARD_SUB_IDS].includes(destination));
    window.history.replaceState(null, '', `#${destination}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    showToast(`Signed in as ${session.role} (${session.email}).`);
  }

  function handleLogout() {
    userRef.current = null;
    setUser(null);
    setPendingTab(null);
    setSidebarOpen(false);
    setDashboardMenuOpen(false);
    setActiveTab('home');
    window.history.replaceState(null, '', '#home');
    window.scrollTo({ top: 0, behavior: 'auto' });
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    showToast('Signed out.');
  }

  if (!user && effectiveTab !== 'home') {
    return (
      <>
        {showSplash && <SplashIntro onDone={markSplashDone} />}
        <LoginView
          onLogin={handleLogin}
          onBackHome={() => navigateTo('home')}
          effectsActive={effectsActive}
        />
        {toast && (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className={`hud-toast ${toast.type === 'error' ? 'error' : ''}`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle size={18} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </div>
        )}
        <button
          type="button"
          className={`fx-stealth-toggle ${effectsActive ? 'on' : 'off'}`}
          onClick={toggleEffects}
          aria-label={effectsActive ? 'Turn animations off' : 'Turn animations on'}
          title={effectsActive ? 'Animations: ON (Click to turn off)' : 'Animations: OFF (Click to turn on)'}
        >
          <Sparkles size={13} aria-hidden="true" />
        </button>
      </>
    );
  }

  return (
    <>
      {showSplash && <SplashIntro onDone={markSplashDone} />}
      <div className={`app-shell ${user && sidebarOpen ? 'sidebar-open' : ''} ${effectsActive ? '' : 'fx-off'}`}>
      {user && sidebarOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      {user && (
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div className="brand-icon" aria-hidden="true">
              <Droplets size={22} />
            </div>
            <div>
              <h1>LifeLine Hub</h1>
              <p>Blood Bank OS</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: '34px', padding: '0.25rem 0.45rem' }}
            aria-label="Close sidebar"
            title="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <nav>
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="nav-section-title">{group.title}</div>
              <ul className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = effectiveTab === item.id;
                  const count = tableCounts[item.id];
                  const isDashParent = item.hasSub;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="nav-btn"
                        aria-current={isCurrent ? 'page' : undefined}
                        aria-expanded={isDashParent ? dashboardMenuOpen : undefined}
                        onClick={() => navigateTo(item.id)}
                      >
                        <span className="nav-btn-left">
                          <Icon size={17} aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {isDashParent ? (
                          dashboardMenuOpen ? (
                            <ChevronDown size={15} aria-hidden="true" />
                          ) : (
                            <ChevronRight size={15} aria-hidden="true" />
                          )
                        ) : (
                          count !== undefined && count !== null && (
                            <span className="nav-count">{count}</span>
                          )
                        )}
                      </button>

                      {isDashParent && dashboardMenuOpen && (
                        <ul className="nav-sublist">
                          {DASHBOARD_SUB_ITEMS.map((sub) => {
                            const SubIcon = sub.icon;
                            const isSubCurrent = effectiveTab === sub.id;
                            return (
                              <li key={sub.id}>
                                <button
                                  type="button"
                                  className="nav-btn nav-subbtn"
                                  aria-current={isSubCurrent ? 'page' : undefined}
                                  onClick={() => navigateTo(sub.id)}
                                >
                                  <span className="nav-btn-left">
                                    <SubIcon size={15} aria-hidden="true" />
                                    <span>{sub.label}</span>
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      )}

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            {user ? (
              <button
                type="button"
                className="menu-toggle"
                aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
                aria-expanded={sidebarOpen}
                title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
                onClick={() => setSidebarOpen((v) => !v)}
              >
                {sidebarOpen ? (
                  <PanelLeftClose size={19} aria-hidden="true" />
                ) : (
                  <PanelLeftOpen size={19} aria-hidden="true" />
                )}
                <span>{sidebarOpen ? 'Close Menu' : 'Menu'}</span>
              </button>
            ) : (
              <div className="brand-icon" style={{ width: '34px', height: '34px', borderRadius: '10px' }} aria-hidden="true">
                <Droplets size={18} />
              </div>
            )}
            <h2>{currentTitle}</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {health.checked && health.mode === 'live' && (
              <div className="db-badge ok">
                <span className="pulse-dot" aria-hidden="true" />
                <span>MySQL Live ({health.database || 'Blood_Bank_Management_System'})</span>
              </div>
            )}
            <div className="theme-dropdown" ref={themeDropdownRef}>
              <button
                type="button"
                className="btn btn-secondary btn-sm theme-dropdown-btn"
                aria-haspopup="menu"
                aria-expanded={themeMenuOpen}
                onClick={() => setThemeMenuOpen((v) => !v)}
              >
                <span className={`theme-swatch ${theme}`} aria-hidden="true" />
                <span>Theme</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {themeMenuOpen && (
                <div className="theme-dropdown-menu" role="menu" aria-label="Choose color theme">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={theme === opt.id}
                      className={`theme-dropdown-item ${theme === opt.id ? 'active' : ''}`}
                      onClick={() => handleThemeChange(opt.id)}
                    >
                      <span className="theme-dropdown-item-left">
                        <span className={`theme-swatch ${opt.swatch}`} aria-hidden="true" />
                        <span>{opt.label}</span>
                      </span>
                      {theme === opt.id && <Check size={14} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {user ? (
              <>
                <div className="user-badge" title={`Signed in as ${user.email}`}>
                  <UserCheck size={14} aria-hidden="true" />
                  <span>{user.name || user.email?.split('@')[0] || 'User'}</span>
                  <span className="user-role-tag">{user.role}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleLogout}
                  title={`Signed in as ${user.email}`}
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigateTo('login')}
              >
                <LogIn size={14} aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        <main className="page-body">
          {effectiveTab === 'home' ? (
            <HomeView key={`home-${refreshKey}`} onNavigate={navigateTo} onToast={showToast} effectsActive={effectsActive} />
          ) : ['dashboard', ...DASHBOARD_SUB_IDS].includes(effectiveTab) ? (
            <DashboardView
              key={`${effectiveTab}-${refreshKey}`}
              section={effectiveTab}
              onNavigate={navigateTo}
              onToast={showToast}
              onDataChange={refreshCounts}
              effectsActive={effectsActive}
            />
          ) : meta[effectiveTab] ? (
            <DataTableView
              key={`${effectiveTab}-${refreshKey}`}
              tableName={effectiveTab}
              config={meta[effectiveTab]}
              onDataChange={refreshCounts}
              onToast={showToast}
            />
          ) : TABLE_IDS.includes(effectiveTab) ? (
            <div className="panel">Loading table configuration...</div>
          ) : (
            <HomeView key={`home-${refreshKey}`} onNavigate={navigateTo} onToast={showToast} effectsActive={effectsActive} />
          )}
        </main>
      </div>

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`hud-toast ${toast.type === 'error' ? 'error' : ''}`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle size={18} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={18} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
      <button
        type="button"
        className={`fx-stealth-toggle ${effectsActive ? 'on' : 'off'}`}
        onClick={toggleEffects}
        aria-label={effectsActive ? 'Turn animations off' : 'Turn animations on'}
        title={effectsActive ? 'Animations: ON (Click to turn off)' : 'Animations: OFF (Click to turn on)'}
      >
        <Sparkles size={13} aria-hidden="true" />
      </button>
      </div>
    </>
  );
}
