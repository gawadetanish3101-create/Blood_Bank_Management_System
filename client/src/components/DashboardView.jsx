import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarClock,
  Droplets,
  HeartHandshake,
  RefreshCw,
  Users,
} from 'lucide-react';
import { api } from '../api';

export default function DashboardView({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading && !data) {
    return <div className="panel">Loading dashboard metrics from MySQL...</div>;
  }

  if (error) {
    return (
      <div className="panel">
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Database connection error:</strong> {error}
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem' }}>
              Make sure MySQL is running, <code>database/schema.sql</code> is imported, and{' '}
              <code>server/.env</code> has your MySQL credentials.
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={loadDashboard}>
          <RefreshCw size={16} aria-hidden="true" /> Retry Connection
        </button>
      </div>
    );
  }

  const counts = data?.counts || {};
  const maxBankUnits = Math.max(...(data?.bankStocks || []).map((b) => Number(b.total_units || 0)), 1);

  const kpis = [
    { label: 'Registered Donors', value: counts.totalDonors ?? 0, icon: HeartHandshake, bg: '#fdecef', color: '#c81e32', target: 'donor' },
    { label: 'Recipients', value: counts.totalRecipients ?? 0, icon: Users, bg: '#eff6ff', color: '#1d4ed8', target: 'recipient' },
    { label: 'Available Blood Units', value: counts.totalUnits ?? 0, icon: Droplets, bg: '#fef2f2', color: '#b91c1c', target: 'blood_stock' },
    { label: 'Blood Banks', value: counts.totalBanks ?? 0, icon: Building2, bg: '#ecfdf5', color: '#047857', target: 'blood_bank' },
    { label: 'Pending Requests', value: counts.pendingRequests ?? 0, icon: Activity, bg: '#fef3c7', color: '#b45309', target: 'blood_request' },
    { label: 'Scheduled Appointments', value: counts.scheduledAppointments ?? 0, icon: CalendarClock, bg: '#f3e8ff', color: '#7e22ce', target: 'appointment' },
  ];

  return (
    <>
      <div className="kpi-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              className="kpi-card"
              onClick={() => onNavigate(item.target)}
              style={{ textAlign: 'start', cursor: 'pointer', width: '100%' }}
            >
              <div>
                <div className="kpi-label">{item.label}</div>
                <div className="kpi-value">{item.value}</div>
              </div>
              <span className="kpi-icon" style={{ background: item.bg, color: item.color }} aria-hidden="true">
                <Icon size={20} />
              </span>
            </button>
          );
        })}
      </div>

      <section className="panel" aria-labelledby="blood-inventory-heading">
        <div className="panel-header">
          <div>
            <h3 id="blood-inventory-heading" className="panel-title">Blood Group Inventory</h3>
            <p className="panel-subtitle">Live units aggregated from <code>blood_stock</code></p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        </div>
        <div className="blood-grid">
          {(data?.stockByGroup || []).map((row) => (
            <div key={row.blood_group} className="blood-tile">
              <span className="blood-tile-group">{row.blood_group}</span>
              <span className="blood-tile-units">{row.total_units} units</span>
              <span className="blood-tile-meta">{row.batch_count} stock batch(es)</span>
            </div>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="panel" aria-labelledby="recent-requests-heading">
          <div className="panel-header">
            <div>
              <h3 id="recent-requests-heading" className="panel-title">Recent Blood Requests</h3>
              <p className="panel-subtitle">Latest hospital & recipient requests</p>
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
                    <td>#{req.request_id}</td>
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

        <section className="panel" aria-labelledby="bank-stock-heading">
          <div className="panel-header">
            <div>
              <h3 id="bank-stock-heading" className="panel-title">Stock by Blood Bank</h3>
              <p className="panel-subtitle">Total available units per blood bank</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('blood_bank')}>
              Manage Banks
            </button>
          </div>
          <div className="bar-list">
            {(data?.bankStocks || []).slice(0, 7).map((bank) => {
              const pct = Math.round((Number(bank.total_units || 0) / maxBankUnits) * 100);
              return (
                <div key={bank.bank_id}>
                  <div className="bar-row-top">
                    <span>{bank.bank_name} ({bank.city})</span>
                    <strong>{bank.total_units} units</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="two-col">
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
                    <td>{don.quantity} ml</td>
                    <td>{don.donation_date}</td>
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

        <section className="panel" aria-labelledby="appointments-heading">
          <div className="panel-header">
            <div>
              <h3 id="appointments-heading" className="panel-title">Appointments Schedule</h3>
              <p className="panel-subtitle">
                Flagged lab tests: <strong>{counts.flaggedTests ?? 0}</strong>
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('appointment')}>
              Manage
            </button>
          </div>
          <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="appointments-heading">
            <table className="data-table" style={{ minInlineSize: '460px' }}>
              <thead>
                <tr>
                  <th scope="col">Donor</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Date & Time</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.upcomingAppointments || []).map((apt) => (
                  <tr key={apt.appointment_id}>
                    <td>{apt.donor_name || '—'}</td>
                    <td>{apt.purpose}</td>
                    <td>{apt.appointment_date} {apt.appointment_time}</td>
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
      </div>
    </>
  );
}
