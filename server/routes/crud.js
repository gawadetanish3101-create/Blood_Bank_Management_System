import { Router } from 'express';
import pool from '../db.js';
import { TABLE_CONFIG } from '../tableConfig.js';

const router = Router();

function getTable(tableName) {
  return TABLE_CONFIG[tableName] || null;
}

function buildErrorResponse(err) {
  const msg = err?.sqlMessage || err?.message || 'Database error';
  const status = err?.code === 'ER_DUP_ENTRY' || err?.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_ROW_IS_REFERENCED_2'
    ? 400
    : 500;
  return { status, message: msg, code: err?.code };
}

router.get('/meta', (_req, res) => {
  res.json(TABLE_CONFIG);
});

router.get('/tables/:table', async (req, res) => {
  const cfg = getTable(req.params.table);
  if (!cfg) return res.status(404).json({ error: 'Unknown table' });

  try {
    const [rows] = await pool.query(`SELECT * FROM \`${req.params.table}\` ORDER BY \`${cfg.primaryKey}\` ASC`);
    res.json(rows);
  } catch (err) {
    const { status, message } = buildErrorResponse(err);
    res.status(status).json({ error: message });
  }
});

router.post('/tables/:table', async (req, res) => {
  const tableName = req.params.table;
  const cfg = getTable(tableName);
  if (!cfg) return res.status(404).json({ error: 'Unknown table' });

  try {
    const payload = { ...req.body };

    if (!cfg.autoIncrement && (payload[cfg.primaryKey] === undefined || payload[cfg.primaryKey] === '' || payload[cfg.primaryKey] === null)) {
      const [[maxRow]] = await pool.query(
        `SELECT COALESCE(MAX(\`${cfg.primaryKey}\`), 0) + 1 AS nextId FROM \`${tableName}\``
      );
      payload[cfg.primaryKey] = maxRow.nextId;
    }

    const writableCols = cfg.columns.filter((col) => {
      if (col.isPk && cfg.autoIncrement && (payload[col.name] === undefined || payload[col.name] === '')) {
        return false;
      }
      return payload[col.name] !== undefined && payload[col.name] !== '';
    });

    if (writableCols.length === 0) {
      return res.status(400).json({ error: 'No valid fields provided' });
    }

    const colNames = writableCols.map((c) => `\`${c.name}\``).join(', ');
    const placeholders = writableCols.map(() => '?').join(', ');
    const values = writableCols.map((c) => (c.type === 'number' ? Number(payload[c.name]) : payload[c.name]));

    const [result] = await pool.query(
      `INSERT INTO \`${tableName}\` (${colNames}) VALUES (${placeholders})`,
      values
    );

    const insertedId = cfg.autoIncrement && result.insertId ? result.insertId : payload[cfg.primaryKey];
    const [rows] = await pool.query(
      `SELECT * FROM \`${tableName}\` WHERE \`${cfg.primaryKey}\` = ?`,
      [insertedId]
    );
    res.status(201).json(rows[0] || { [cfg.primaryKey]: insertedId });
  } catch (err) {
    const { status, message } = buildErrorResponse(err);
    res.status(status).json({ error: message });
  }
});

router.put('/tables/:table/:id', async (req, res) => {
  const tableName = req.params.table;
  const cfg = getTable(tableName);
  if (!cfg) return res.status(404).json({ error: 'Unknown table' });

  try {
    const payload = { ...req.body };
    const editableCols = cfg.columns.filter(
      (col) => !col.isPk && payload[col.name] !== undefined
    );

    if (editableCols.length === 0) {
      return res.status(400).json({ error: 'No updatable fields provided' });
    }

    const setClause = editableCols.map((c) => `\`${c.name}\` = ?`).join(', ');
    const values = editableCols.map((c) => {
      const val = payload[c.name];
      if (val === '' && !c.required) return null;
      return c.type === 'number' ? Number(val) : val;
    });
    values.push(req.params.id);

    const [result] = await pool.query(
      `UPDATE \`${tableName}\` SET ${setClause} WHERE \`${cfg.primaryKey}\` = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: `${cfg.singular} not found` });
    }

    const [rows] = await pool.query(
      `SELECT * FROM \`${tableName}\` WHERE \`${cfg.primaryKey}\` = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    const { status, message } = buildErrorResponse(err);
    res.status(status).json({ error: message });
  }
});

router.delete('/tables/:table/:id', async (req, res) => {
  const tableName = req.params.table;
  const cfg = getTable(tableName);
  if (!cfg) return res.status(404).json({ error: 'Unknown table' });

  try {
    const [result] = await pool.query(
      `DELETE FROM \`${tableName}\` WHERE \`${cfg.primaryKey}\` = ?`,
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: `${cfg.singular} not found` });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    const { status, message } = buildErrorResponse(err);
    res.status(status).json({ error: message });
  }
});

export default router;
