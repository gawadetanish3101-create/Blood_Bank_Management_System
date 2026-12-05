import { INITIAL_SAMPLE_DATA, TABLE_META } from './sampleData';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const STORAGE_KEY = 'bloodbank_demo_db_v1';

let backendMode = null; // 'live' | 'demo'
const modeListeners = new Set();

function notifyMode(mode) {
  backendMode = mode;
  modeListeners.forEach((cb) => cb(mode));
}

function loadDemoDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const fresh = structuredClone(INITIAL_SAMPLE_DATA);
  saveDemoDb(fresh);
  return fresh;
}

function saveDemoDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage errors
  }
}

async function fetchJson(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function computeDemoDashboard(db) {
  const donors = db.donor || [];
  const recipients = db.recipient || [];
  const banks = db.blood_bank || [];
  const hospitals = db.hospital || [];
  const stock = db.blood_stock || [];
  const requests = db.blood_request || [];
  const donations = db.blood_donation || [];
  const appointments = db.appointment || [];
  const tests = db.blood_test || [];

  const counts = {
    totalDonors: donors.length,
    totalRecipients: recipients.length,
    totalBanks: banks.length,
    totalHospitals: hospitals.length,
    totalUnits: stock.reduce((sum, r) => sum + Number(r.units_available || 0), 0),
    pendingRequests: requests.filter((r) => r.request_status === 'Pending').length,
    pendingDonations: donations.filter((d) => String(d.donation_status).toLowerCase().includes('pending')).length,
    scheduledAppointments: appointments.filter((a) => a.appointment_status === 'Scheduled').length,
    flaggedTests: tests.filter(
      (t) => t.HIV_result === 'Positive' || t.Hepatitis_result === 'Positive' || t.malaria_result === 'Positive'
    ).length,
  };

  const order = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
  const stockMap = new Map();
  for (const s of stock) {
    const entry = stockMap.get(s.blood_group) || { blood_group: s.blood_group, total_units: 0, batch_count: 0 };
    entry.total_units += Number(s.units_available || 0);
    entry.batch_count += 1;
    stockMap.set(s.blood_group, entry);
  }
  const stockByGroup = [...stockMap.values()].sort(
    (a, b) => order.indexOf(a.blood_group) - order.indexOf(b.blood_group)
  );

  const donorMap = new Map(donors.map((d) => [d.donor_id, d]));
  const recipientMap = new Map(recipients.map((r) => [r.recipient_id, r]));
  const hospitalMap = new Map(hospitals.map((h) => [h.hospital_id, h]));
  const bankMap = new Map(banks.map((b) => [b.bank_id, b]));

  const recentRequests = [...requests]
    .sort((a, b) => b.request_id - a.request_id)
    .slice(0, 6)
    .map((br) => ({
      ...br,
      recipient_name: recipientMap.get(Number(br.recipient_id))?.name || null,
      hospital_city: hospitalMap.get(Number(br.hospital_id))?.city || null,
      hospital_address: hospitalMap.get(Number(br.hospital_id))?.Address || null,
    }));

  const recentDonations = [...donations]
    .sort((a, b) => b.donation_id - a.donation_id)
    .slice(0, 6)
    .map((bd) => ({
      ...bd,
      donor_name: donorMap.get(Number(bd.donor_id))?.name || null,
      bank_name: bankMap.get(Number(bd.bank_id))?.bank_name || null,
    }));

  const bankStocks = banks
    .map((bb) => ({
      bank_id: bb.bank_id,
      bank_name: bb.bank_name,
      city: bb.city,
      total_units: stock
        .filter((s) => Number(s.bank_id) === Number(bb.bank_id))
        .reduce((sum, s) => sum + Number(s.units_available || 0), 0),
    }))
    .sort((a, b) => b.total_units - a.total_units);

  const upcomingAppointments = [...appointments]
    .sort((a, b) => `${a.appointment_date} ${a.appointment_time}`.localeCompare(`${b.appointment_date} ${b.appointment_time}`))
    .slice(0, 6)
    .map((a) => ({
      ...a,
      donor_name: donorMap.get(Number(a.donor_id))?.name || null,
      bank_name: bankMap.get(Number(a.bank_id))?.bank_name || null,
    }));

  return { counts, stockByGroup, recentRequests, recentDonations, bankStocks, upcomingAppointments };
}

function validateDemoRow(table, row, existingRows, ignoreId = null) {
  const cfg = TABLE_META[table];
  if (!cfg) throw new Error(`Unknown table: ${table}`);

  if (table === 'donor' && Number(row.age) < 18) {
    throw new Error('Check constraint violated: donor age must be >= 18.');
  }
  if (table === 'recipient' && Number(row.age) < 0) {
    throw new Error('Check constraint violated: recipient age must be >= 0.');
  }
  if (table === 'blood_donation' && Number(row.quantity) >= 350) {
    throw new Error('Check constraint violated: donation quantity must be < 350 ml.');
  }
  if (table === 'doctor' && Number(row.experience) < 0) {
    throw new Error('Check constraint violated: experience must be >= 0.');
  }
  if (table === 'staff' && Number(row.salary) <= 0) {
    throw new Error('Check constraint violated: salary must be > 0.');
  }
  if ((table === 'doctor' || table === 'staff') && String(row.phone || '').length !== 10) {
    throw new Error('Check constraint violated: phone must be exactly 10 digits.');
  }

  for (const uniqueCol of ['phone', 'email', 'licence_number']) {
    if (row[uniqueCol] !== undefined && row[uniqueCol] !== '') {
      const dup = existingRows.find(
        (r) =>
          Number(r[cfg.primaryKey]) !== Number(ignoreId) &&
          String(r[uniqueCol]).toLowerCase() === String(row[uniqueCol]).toLowerCase()
      );
      if (dup) {
        throw new Error(`Duplicate entry for unique field '${uniqueCol}': ${row[uniqueCol]}`);
      }
    }
  }
}

async function withFallback(liveFn, demoFn) {
  if (backendMode === 'demo') {
    return demoFn();
  }
  try {
    const res = await liveFn();
    if (backendMode !== 'live') notifyMode('live');
    return res;
  } catch (err) {
    // Only fall back when API/DB is unavailable (network error, 404 from static host, 5xx DB disconnect)
    if (!err.status || err.status === 404 || err.status >= 500) {
      if (backendMode !== 'demo') notifyMode('demo');
      return demoFn();
    }
    throw err;
  }
}

export const api = {
  getMode: () => backendMode,
  subscribeMode: (cb) => {
    modeListeners.add(cb);
    return () => modeListeners.delete(cb);
  },
  resetDemoData: () => {
    const fresh = structuredClone(INITIAL_SAMPLE_DATA);
    saveDemoDb(fresh);
    return fresh;
  },
  retryLiveConnection: async () => {
    backendMode = null;
    return api.getHealth();
  },
  getHealth: async () => {
    try {
      const res = await fetchJson('/health');
      notifyMode('live');
      return { ...res, mode: 'live' };
    } catch {
      notifyMode('demo');
      return { ok: true, mode: 'demo', database: 'Blood_Bank_Management_System (Preview)' };
    }
  },
  getMeta: () =>
    withFallback(
      () => fetchJson('/meta'),
      () => TABLE_META
    ),
  getDashboard: () =>
    withFallback(
      () => fetchJson('/dashboard'),
      () => computeDemoDashboard(loadDemoDb())
    ),
  getTableRows: (table) =>
    withFallback(
      () => fetchJson(`/tables/${table}`),
      () => {
        const db = loadDemoDb();
        const cfg = TABLE_META[table];
        return [...(db[table] || [])].sort((a, b) => Number(a[cfg.primaryKey]) - Number(b[cfg.primaryKey]));
      }
    ),
  createRow: (table, payload) =>
    withFallback(
      () => fetchJson(`/tables/${table}`, { method: 'POST', body: JSON.stringify(payload) }),
      () => {
        const db = loadDemoDb();
        const cfg = TABLE_META[table];
        const rows = db[table] || [];
        const newRow = { ...payload };
        for (const col of cfg.columns) {
          if (col.type === 'number' && newRow[col.name] !== '' && newRow[col.name] !== undefined) {
            newRow[col.name] = Number(newRow[col.name]);
          }
        }
        if (newRow[cfg.primaryKey] === '' || newRow[cfg.primaryKey] === undefined) {
          const maxId = rows.reduce((m, r) => Math.max(m, Number(r[cfg.primaryKey] || 0)), 0);
          newRow[cfg.primaryKey] = maxId + 1;
        } else if (rows.some((r) => Number(r[cfg.primaryKey]) === Number(newRow[cfg.primaryKey]))) {
          throw new Error(`Duplicate primary key ${cfg.primaryKey} = ${newRow[cfg.primaryKey]}`);
        }
        validateDemoRow(table, newRow, rows);
        db[table] = [...rows, newRow];
        saveDemoDb(db);
        return newRow;
      }
    ),
  updateRow: (table, id, payload) =>
    withFallback(
      () => fetchJson(`/tables/${table}/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      () => {
        const db = loadDemoDb();
        const cfg = TABLE_META[table];
        const rows = db[table] || [];
        const idx = rows.findIndex((r) => Number(r[cfg.primaryKey]) === Number(id));
        if (idx === -1) throw new Error(`${cfg.singular} #${id} not found`);
        const updated = { ...rows[idx], ...payload };
        for (const col of cfg.columns) {
          if (col.type === 'number' && updated[col.name] !== '' && updated[col.name] !== undefined) {
            updated[col.name] = Number(updated[col.name]);
          }
        }
        validateDemoRow(table, updated, rows, id);
        rows[idx] = updated;
        db[table] = rows;
        saveDemoDb(db);
        return updated;
      }
    ),
  deleteRow: (table, id) =>
    withFallback(
      () => fetchJson(`/tables/${table}/${id}`, { method: 'DELETE' }),
      () => {
        const db = loadDemoDb();
        const cfg = TABLE_META[table];
        db[table] = (db[table] || []).filter((r) => Number(r[cfg.primaryKey]) !== Number(id));
        saveDemoDb(db);
        return { deleted: true, id };
      }
    ),
  runDonorsByBloodGroup: (bloodGroup) =>
    withFallback(
      () => fetchJson(`/procedures/donors-by-blood-group?blood_group=${encodeURIComponent(bloodGroup)}`),
      () => {
        const db = loadDemoDb();
        return (db.blood_request || []).filter((r) => r.blood_group === bloodGroup);
      }
    ),
  runDonationsByDonor: (donorId) =>
    withFallback(
      () => fetchJson(`/procedures/donations-by-donor/${encodeURIComponent(donorId)}`),
      () => {
        const db = loadDemoDb();
        return (db.blood_donation || []).filter((d) => Number(d.donor_id) === Number(donorId));
      }
    ),
  runRecipientsByHospital: (hospitalId) =>
    withFallback(
      () => fetchJson(`/procedures/recipients-by-hospital/${encodeURIComponent(hospitalId)}`),
      () => {
        const db = loadDemoDb();
        return (db.recipient || []).filter((r) => Number(r.hospital_id) === Number(hospitalId));
      }
    ),
  runStockByBank: (bankId) =>
    withFallback(
      () => fetchJson(`/procedures/stock-by-bank/${encodeURIComponent(bankId)}`),
      () => {
        const db = loadDemoDb();
        return (db.blood_stock || [])
          .filter((s) => Number(s.bank_id) === Number(bankId))
          .map(({ bank_id, blood_group, units_available }) => ({ bank_id, blood_group, units_available }));
      }
    ),
};
