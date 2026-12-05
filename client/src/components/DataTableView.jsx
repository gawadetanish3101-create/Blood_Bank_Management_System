import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  LayoutGrid,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function formatFkLabel(fkTable, row) {
  switch (fkTable) {
    case 'donor':
      return `#${row.donor_id} — ${row.name} (${row.blood_group})`;
    case 'hospital':
      return `#${row.hospital_id} — ${row.Address}, ${row.city}`;
    case 'recipient':
      return `#${row.recipient_id} — ${row.name} (${row.blood_group})`;
    case 'blood_bank':
      return `#${row.bank_id} — ${row.bank_name} (${row.city})`;
    case 'blood_donation':
      return `#${row.donation_id} — Donor #${row.donor_id} (${row.blood_group}, ${row.donation_date})`;
    case 'blood_request':
      return `#${row.request_id} — Recipient #${row.recipient_id} (${row.blood_group}, ${row.request_status})`;
    case 'blood_stock':
      return `#${row.stock_id} — ${row.blood_group} ${row.component_type} (${row.units_available} units)`;
    default:
      return String(Object.values(row)[0]);
  }
}

function renderCellBadge(colName, value) {
  if (value === null || value === undefined || value === '') return '—';
  const str = String(value);

  if (colName === 'blood_group') {
    return <span className="pill pill-blood">{str}</span>;
  }
  if (
    colName === 'donation_status' ||
    colName === 'request_status' ||
    colName === 'status' ||
    colName === 'appointment_status'
  ) {
    const low = str.toLowerCase();
    const cls =
      low === 'done' || low === 'completed'
        ? 'pill-green'
        : low === 'cancelled'
        ? 'pill-red'
        : low === 'scheduled'
        ? 'pill-blue'
        : 'pill-amber';
    return <span className={`pill ${cls}`}>{str}</span>;
  }
  if (colName === 'priority') {
    return <span className={`pill ${str === 'High' ? 'pill-red' : 'pill-blue'}`}>{str}</span>;
  }
  if (colName === 'HIV_result' || colName === 'Hepatitis_result' || colName === 'malaria_result') {
    return <span className={`pill ${str === 'Positive' ? 'pill-red' : 'pill-green'}`}>{str}</span>;
  }
  return str;
}

function attachLightDismissFallback(dialogEl, onClose) {
  if (!dialogEl || 'closedBy' in HTMLDialogElement.prototype) return () => {};
  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dialogEl.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e) => {
    if (pressedOutside && isOutside(e)) onClose();
  };
  dialogEl.addEventListener('pointerdown', onDown);
  dialogEl.addEventListener('pointerup', onUp);
  function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return () => {
    dialogEl.removeEventListener('pointerdown', onDown);
    dialogEl.removeEventListener('pointerup', onUp);
  };
}

export default function DataTableView({ tableName, config, onDataChange, onToast }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [bloodFilter, setBloodFilter] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [sortCol, setSortCol] = useState(config.primaryKey);
  const [sortDir, setSortDir] = useState('ascending');
  const [statusMessage, setStatusMessage] = useState('');

  const [fkOptions, setFkOptions] = useState({});
  const [editingRow, setEditingRow] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const formDialogRef = useRef(null);
  const deleteDialogRef = useRef(null);
  const captionId = useId();
  const formTitleId = useId();
  const deleteTitleId = useId();

  const hasBloodGroup = config.columns.some((c) => c.name === 'blood_group');

  async function loadRows() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTableRows(tableName);
      setRows(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadForeignKeys() {
    const fkTables = [...new Set(config.columns.map((c) => c.fk).filter(Boolean))];
    if (fkTables.length === 0) return;
    const entries = await Promise.all(
      fkTables.map(async (fkTable) => {
        try {
          const fkRows = await api.getTableRows(fkTable);
          return [fkTable, fkRows];
        } catch {
          return [fkTable, []];
        }
      })
    );
    setFkOptions(Object.fromEntries(entries));
  }

  useEffect(() => {
    setSearch('');
    setBloodFilter('');
    setSortCol(config.primaryKey);
    setSortDir('ascending');
    setStatusMessage('');
    loadRows();
    loadForeignKeys();
  }, [tableName]);

  useEffect(() => {
    const c1 = attachLightDismissFallback(formDialogRef.current, () => formDialogRef.current?.close());
    const c2 = attachLightDismissFallback(deleteDialogRef.current, () => deleteDialogRef.current?.close());
    function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return () => {
      c1();
      c2();
    };
  }, []);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (bloodFilter && row.blood_group !== bloodFilter) return false;
      if (!q) return true;
      return config.columns.some((c) =>
        String(row[c.name] ?? '')
          .toLowerCase()
          .includes(q)
      );
    });

    const colCfg = config.columns.find((c) => c.name === sortCol);
    const factor = sortDir === 'ascending' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (av === bv) return 0;
      if (av === null || av === undefined) return -1 * factor;
      if (bv === null || bv === undefined) return 1 * factor;
      if (colCfg?.type === 'number') {
        return factor * (Number(av) - Number(bv));
      }
      return factor * collator.compare(String(av), String(bv));
    });
  }, [rows, search, bloodFilter, sortCol, sortDir, config.columns]);

  function handleSort(col) {
    const nextDir = sortCol === col.name && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortCol(col.name);
    setSortDir(nextDir);
    setStatusMessage(`Sorted by ${col.label}, ${nextDir}, ${filteredAndSorted.length} rows`);
  }

  function openAddModal() {
    const defaults = {};
    for (const col of config.columns) {
      if (col.isPk) {
        defaults[col.name] = '';
      } else if (col.default !== undefined) {
        defaults[col.name] = col.default;
      } else if (col.options?.length) {
        defaults[col.name] = col.options[0];
      } else {
        defaults[col.name] = '';
      }
    }
    setEditingRow(null);
    setFormValues(defaults);
    setFormError('');
    formDialogRef.current?.showModal();
  }

  function openEditModal(row) {
    const initial = {};
    for (const col of config.columns) {
      initial[col.name] = row[col.name] ?? '';
    }
    setEditingRow(row);
    setFormValues(initial);
    setFormError('');
    formDialogRef.current?.showModal();
  }

  function openDeleteModal(row) {
    setDeleteTarget(row);
    setDeleteError('');
    deleteDialogRef.current?.showModal();
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingRow) {
        await api.updateRow(tableName, editingRow[config.primaryKey], formValues);
        const msg = `Updated ${config.singular} #${editingRow[config.primaryKey]}.`;
        setStatusMessage(msg);
        onToast?.(msg);
      } else {
        const created = await api.createRow(tableName, formValues);
        const msg = `Added new ${config.singular} #${created[config.primaryKey] ?? ''}.`;
        setStatusMessage(msg);
        onToast?.(msg);
      }
      formDialogRef.current?.close();
      await loadRows();
      onDataChange?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setDeleteError('');
    try {
      const id = deleteTarget[config.primaryKey];
      await api.deleteRow(tableName, id);
      deleteDialogRef.current?.close();
      const msg = `Deleted ${config.singular} #${id}.`;
      setStatusMessage(msg);
      onToast?.(msg);
      await loadRows();
      onDataChange?.();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">{config.label}</h3>
          <p className="panel-subtitle">
            Table <code>{tableName}</code> • {filteredAndSorted.length} of {rows.length} record(s)
          </p>
          {config.constraints && (
            <div className="constraints-bar">
              <span>SQL Constraints: {config.constraints}</span>
            </div>
          )}
        </div>

        <div className="toolbar">
          <search className="search-box">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <label htmlFor={`search-${tableName}`} className="visually-hidden">
              Search {config.label}
            </label>
            <input
              id={`search-${tableName}`}
              type="search"
              className="search-input"
              placeholder={`Search ${config.label.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </search>

          {hasBloodGroup && (
            <select
              aria-label="Filter by blood group"
              className="search-input"
              style={{ width: 'auto', paddingInlineStart: '0.75rem' }}
              value={bloodFilter}
              onChange={(e) => setBloodFilter(e.target.value)}
            >
              <option value="">All Groups</option>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          )}

          <div className="segmented" role="group" aria-label="Display layout">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
            >
              <Table2 size={14} aria-hidden="true" /> Table
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={viewMode === 'cards'}
              onClick={() => setViewMode('cards')}
            >
              <LayoutGrid size={14} aria-hidden="true" /> Cards
            </button>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
            <Download size={16} aria-hidden="true" /> Export CSV
          </button>

          <button type="button" className="btn btn-secondary" onClick={loadRows}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>

          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} aria-hidden="true" /> Add {config.singular}
          </button>
        </div>
      </div>

      <div role="status" aria-live="polite" className="visually-hidden">
        {statusMessage}
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && rows.length === 0 ? (
        <p>Loading {config.label.toLowerCase()}...</p>
      ) : viewMode === 'cards' ? (
        <div className="entity-grid">
          {filteredAndSorted.map((row) => (
            <article key={row[config.primaryKey]} className="entity-card">
              <div className="entity-card-head">
                <strong className="mono" style={{ color: '#fda4af' }}>
                  #{row[config.primaryKey]}
                </strong>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(row)}
                    aria-label={`Edit ${config.singular} ${row[config.primaryKey]}`}
                  >
                    <Pencil size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => openDeleteModal(row)}
                    aria-label={`Delete ${config.singular} ${row[config.primaryKey]}`}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="entity-kv">
                {config.columns
                  .filter((c) => !c.isPk)
                  .map((col) => (
                    <div key={col.name} style={{ display: 'contents' }}>
                      <span className="entity-k">{col.label}</span>
                      <span className="entity-v">{renderCellBadge(col.name, row[col.name])}</span>
                    </div>
                  ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby={captionId}>
          <table className="data-table">
            <caption id={captionId}>
              {config.label} table ({filteredAndSorted.length} visible rows)
            </caption>
            <thead>
              <tr>
                {config.columns.map((col) => {
                  const isSorted = sortCol === col.name;
                  function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return (
                    <th key={col.name} scope="col" aria-sort={isSorted ? sortDir : undefined}>
                      <button
                        type="button"
                        className="sort-btn"
                        aria-description="Sortable"
                        onClick={() => handleSort(col)}
                      >
                        <span>{col.label}</span>
                        <span className="sort-indicator" aria-hidden="true">
                          {isSorted ? (
                            sortDir === 'ascending' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
                          ) : (
                            <ArrowUpDown size={14} />
                          )}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={config.columns.length + 1} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No records match your search.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row) => (
                  <tr key={row[config.primaryKey]}>
                    {config.columns.map((col) => (
                      <td key={col.name} className={col.isPk || col.type === 'date' || col.type === 'time' ? 'mono' : undefined}>
                        {renderCellBadge(col.name, row[col.name])}
                      </td>
                    ))}
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(row)}
                          aria-label={`Edit ${config.singular} ${row[config.primaryKey]}`}
                        >
                          <Pencil size={14} aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => openDeleteModal(row)}
                          aria-label={`Delete ${config.singular} ${row[config.primaryKey]}`}
                        >
                          <Trash2 size={14} aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Native Modal Dialog */}
      <dialog ref={formDialogRef} className="app-dialog" closedby="any" aria-labelledby={formTitleId}>
        <div className="dialog-head">
          <h1 id={formTitleId}>
            {editingRow ? `Edit ${config.singular} #${editingRow[config.primaryKey]}` : `Add New ${config.singular}`}
          </h1>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => formDialogRef.current?.close()}
            aria-label="Close dialog"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          <div className="dialog-body">
            <div className="form-stack">
              {formError && (
                <div className="alert alert-error" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {config.columns.map((col, idx) => {
                if (col.isPk && editingRow) return null;
                if (col.isPk && config.autoIncrement) return null;

                const inputId = `field-${tableName}-${col.name}`;
                const fkList = col.fk ? fkOptions[col.fk] || [] : null;

                function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return (
                  <div key={col.name} className="field">
                    <label htmlFor={inputId}>
                      {col.label}
                      {col.required && <span aria-hidden="true" style={{ color: 'var(--crimson)' }}> *</span>}
                    </label>

                    {col.isPk && !config.autoIncrement ? (
                      <>
                        <input
                          id={inputId}
                          name={col.name}
                          type="number"
                          min={1}
                          value={formValues[col.name] ?? ''}
                          onChange={(e) => setFormValues({ ...formValues, [col.name]: e.target.value })}
                          placeholder="Leave blank to auto-assign next ID"
                        />
                        <span className="field-hint">Optional — auto-increments if left blank.</span>
                      </>
                    ) : fkList && fkList.length > 0 ? (
                      <select
                        id={inputId}
                        name={col.name}
                        required={col.required}
                        autoFocus={idx === 1}
                        value={formValues[col.name] ?? ''}
                        onChange={(e) => setFormValues({ ...formValues, [col.name]: e.target.value })}
                      >
                        <option value="">Select {col.label}...</option>
                        {fkList.map((fkRow) => {
                          const fkVal = Object.values(fkRow)[0];
                          function handleExportCsv() {
    if (filteredAndSorted.length === 0) {
      onToast?.('No rows to export.', 'error');
      return;
    }
    const headers = config.columns.map((c) => c.name);
    const escapeCsv = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [
      headers.join(','),
      ...filteredAndSorted.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast?.(`Exported ${filteredAndSorted.length} rows to ${tableName}.csv`);
  }

  return (
                            <option key={fkVal} value={fkVal}>
                              {formatFkLabel(col.fk, fkRow)}
                            </option>
                          );
                        })}
                      </select>
                    ) : col.options ? (
                      <select
                        id={inputId}
                        name={col.name}
                        required={col.required}
                        autoFocus={idx === 0 || (idx === 1 && config.columns[0]?.isPk)}
                        value={formValues[col.name] ?? ''}
                        onChange={(e) => setFormValues({ ...formValues, [col.name]: e.target.value })}
                      >
                        {col.options.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={inputId}
                        name={col.name}
                        type={col.type}
                        required={col.required}
                        min={col.min}
                        max={col.max}
                        step={col.name === 'salary' ? '0.01' : undefined}
                        autoFocus={idx === 0 || (idx === 1 && config.columns[0]?.isPk)}
                        value={formValues[col.name] ?? ''}
                        onChange={(e) => setFormValues({ ...formValues, [col.name]: e.target.value })}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="dialog-foot">
            <button type="button" className="btn btn-secondary" onClick={() => formDialogRef.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingRow ? 'Save Changes' : `Create ${config.singular}`}
            </button>
          </div>
        </form>
      </dialog>

      {/* Delete Confirmation Native Modal Dialog */}
      <dialog ref={deleteDialogRef} className="app-dialog" closedby="any" aria-labelledby={deleteTitleId}>
        <div className="dialog-head">
          <h1 id={deleteTitleId}>Delete {config.singular}?</h1>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => deleteDialogRef.current?.close()}
            aria-label="Close dialog"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          {deleteError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{deleteError}</span>
            </div>
          )}
          <p style={{ margin: 0 }}>
            Are you sure you want to delete {config.singular}{' '}
            <strong className="mono">#{deleteTarget?.[config.primaryKey]}</strong>? This action cannot be undone.
          </p>
        </div>

        <div className="dialog-foot">
          <button type="button" className="btn btn-secondary" autoFocus onClick={() => deleteDialogRef.current?.close()}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" disabled={saving} onClick={handleConfirmDelete}>
            {saving ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </dialog>
    </section>
  );
}
