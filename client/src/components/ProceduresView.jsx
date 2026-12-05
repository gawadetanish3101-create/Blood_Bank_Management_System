import { useEffect, useState } from 'react';
import { Play, Terminal } from 'lucide-react';
import { api } from '../api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export default function ProceduresView() {
  const [donors, setDonors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [banks, setBanks] = useState([]);

  const [bloodGroup, setBloodGroup] = useState('B+');
  const [donorId, setDonorId] = useState('1');
  const [hospitalId, setHospitalId] = useState('1');
  const [bankId, setBankId] = useState('1');

  const [results, setResults] = useState([]);
  const [executedSql, setExecutedSql] = useState('');
  const [activeTitle, setActiveTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getTableRows('donor').catch(() => []),
      api.getTableRows('hospital').catch(() => []),
      api.getTableRows('blood_bank').catch(() => []),
    ]).then(([d, h, b]) => {
      setDonors(d);
      setHospitals(h);
      setBanks(b);
    });
  }, []);

  async function runProcedure(title, sql, fn) {
    setLoading(true);
    setError('');
    setActiveTitle(title);
    setExecutedSql(sql);
    try {
      const rows = await fn();
      setResults(rows);
    } catch (err) {
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  const columns = results.length > 0 ? Object.keys(results[0]) : [];

  return (
    <>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">MySQL Stored Procedures</h3>
            <p className="panel-subtitle">
              Execute the 4 stored procedures defined in <code>database/schema.sql</code> directly against MySQL.
            </p>
          </div>
        </div>

        <div className="proc-grid">
          <form
            className="panel"
            style={{ background: 'var(--surface-subtle)' }}
            onSubmit={(e) => {
              e.preventDefault();
              runProcedure(
                'GetDonorsByBloodGroup',
                `CALL GetDonorsByBloodGroup('${bloodGroup}');`,
                () => api.runDonorsByBloodGroup(bloodGroup)
              );
            }}
          >
            <h4 style={{ margin: '0 0 0.35rem' }}>1. GetDonorsByBloodGroup</h4>
            <p className="panel-subtitle" style={{ marginBottom: '0.85rem' }}>
              Queries matching records for the selected blood group.
            </p>
            <div className="field">
              <label htmlFor="proc-bg">Blood Group</label>
              <select id="proc-bg" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.9rem', width: '100%' }}>
              <Play size={16} aria-hidden="true" /> Run Procedure
            </button>
          </form>

          <form
            className="panel"
            style={{ background: 'var(--surface-subtle)' }}
            onSubmit={(e) => {
              e.preventDefault();
              runProcedure(
                'GetDonationsByDonor',
                `CALL GetDonationsByDonor(${donorId});`,
                () => api.runDonationsByDonor(donorId)
              );
            }}
          >
            <h4 style={{ margin: '0 0 0.35rem' }}>2. GetDonationsByDonor</h4>
            <p className="panel-subtitle" style={{ marginBottom: '0.85rem' }}>
              Displays all donation records for a donor ID.
            </p>
            <div className="field">
              <label htmlFor="proc-donor">Donor</label>
              <select id="proc-donor" value={donorId} onChange={(e) => setDonorId(e.target.value)}>
                {donors.length > 0
                  ? donors.map((d) => (
                      <option key={d.donor_id} value={d.donor_id}>
                        #{d.donor_id} — {d.name} ({d.blood_group})
                      </option>
                    ))
                  : [1, 2, 3, 4, 5].map((id) => (
                      <option key={id} value={id}>Donor #{id}</option>
                    ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.9rem', width: '100%' }}>
              <Play size={16} aria-hidden="true" /> Run Procedure
            </button>
          </form>

          <form
            className="panel"
            style={{ background: 'var(--surface-subtle)' }}
            onSubmit={(e) => {
              e.preventDefault();
              runProcedure(
                'GetRecipientsByHospital',
                `CALL GetRecipientsByHospital(${hospitalId});`,
                () => api.runRecipientsByHospital(hospitalId)
              );
            }}
          >
            <h4 style={{ margin: '0 0 0.35rem' }}>3. GetRecipientsByHospital</h4>
            <p className="panel-subtitle" style={{ marginBottom: '0.85rem' }}>
              Displays recipients registered at a hospital.
            </p>
            <div className="field">
              <label htmlFor="proc-hosp">Hospital</label>
              <select id="proc-hosp" value={hospitalId} onChange={(e) => setHospitalId(e.target.value)}>
                {hospitals.length > 0
                  ? hospitals.map((h) => (
                      <option key={h.hospital_id} value={h.hospital_id}>
                        #{h.hospital_id} — {h.Address}, {h.city}
                      </option>
                    ))
                  : [1, 2, 3, 4, 5].map((id) => (
                      <option key={id} value={id}>Hospital #{id}</option>
                    ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.9rem', width: '100%' }}>
              <Play size={16} aria-hidden="true" /> Run Procedure
            </button>
          </form>

          <form
            className="panel"
            style={{ background: 'var(--surface-subtle)' }}
            onSubmit={(e) => {
              e.preventDefault();
              runProcedure(
                'GetAvailableStockByBank',
                `CALL GetAvailableStockByBank(${bankId});`,
                () => api.runStockByBank(bankId)
              );
            }}
          >
            <h4 style={{ margin: '0 0 0.35rem' }}>4. GetAvailableStockByBank</h4>
            <p className="panel-subtitle" style={{ marginBottom: '0.85rem' }}>
              Displays blood groups & units available in a blood bank.
            </p>
            <div className="field">
              <label htmlFor="proc-bank">Blood Bank</label>
              <select id="proc-bank" value={bankId} onChange={(e) => setBankId(e.target.value)}>
                {banks.length > 0
                  ? banks.map((b) => (
                      <option key={b.bank_id} value={b.bank_id}>
                        #{b.bank_id} — {b.bank_name} ({b.city})
                      </option>
                    ))
                  : [1, 2, 3, 4, 5].map((id) => (
                      <option key={id} value={id}>Bank #{id}</option>
                    ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.9rem', width: '100%' }}>
              <Play size={16} aria-hidden="true" /> Run Procedure
            </button>
          </form>
        </div>
      </section>

      {executedSql && (
        <section className="panel" aria-live="polite">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Result: {activeTitle}</h3>
              <p className="panel-subtitle">{results.length} row(s) returned</p>
            </div>
          </div>

          <div className="sql-preview" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Terminal size={15} aria-hidden="true" />
            <code>{executedSql}</code>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <p>Executing stored procedure...</p>
          ) : results.length === 0 && !error ? (
            <p style={{ color: 'var(--text-muted)' }}>No matching rows returned by this procedure.</p>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Stored procedure results">
              <table className="data-table">
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th key={col} scope="col">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((row, idx) => (
                    <tr key={idx}>
                      {columns.map((col) => (
                        <td key={col}>{row[col] ?? '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
