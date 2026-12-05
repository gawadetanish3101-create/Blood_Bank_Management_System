import { Router } from 'express';
import pool from '../db.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: process.env.DB_NAME || 'Blood_Bank_Management_System' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/dashboard', async (_req, res) => {
  try {
    const [
      [[counts]],
      [stockByGroup],
      [recentRequests],
      [recentDonations],
      [bankStocks],
      [upcomingAppointments],
    ] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*) FROM donor) AS totalDonors,
          (SELECT COUNT(*) FROM recipient) AS totalRecipients,
          (SELECT COUNT(*) FROM blood_bank) AS totalBanks,
          (SELECT COUNT(*) FROM hospital) AS totalHospitals,
          (SELECT COALESCE(SUM(units_available), 0) FROM blood_stock) AS totalUnits,
          (SELECT COUNT(*) FROM blood_request WHERE request_status = 'Pending') AS pendingRequests,
          (SELECT COUNT(*) FROM blood_donation WHERE FIND_IN_SET('pending', donation_status)) AS pendingDonations,
          (SELECT COUNT(*) FROM appointment WHERE appointment_status = 'Scheduled') AS scheduledAppointments,
          (SELECT COUNT(*) FROM blood_test WHERE HIV_result = 'Positive' OR Hepatitis_result = 'Positive' OR malaria_result = 'Positive') AS flaggedTests
      `),
      pool.query(`
        SELECT blood_group, SUM(units_available) AS total_units, COUNT(*) AS batch_count
        FROM blood_stock
        GROUP BY blood_group
        ORDER BY FIELD(blood_group, 'O+','O-','A+','A-','B+','B-','AB+','AB-')
      `),
      pool.query(`
        SELECT br.request_id, br.blood_group, br.request_date, br.priority, br.request_status,
               r.name AS recipient_name, h.city AS hospital_city, h.Address AS hospital_address
        FROM blood_request br
        LEFT JOIN recipient r ON br.recipient_id = r.recipient_id
        LEFT JOIN hospital h ON br.hospital_id = h.hospital_id
        ORDER BY br.request_id DESC
        LIMIT 6
      `),
      pool.query(`
        SELECT bd.donation_id, bd.donation_date, bd.blood_group, bd.quantity, bd.hemoglobin_level, bd.donation_status,
               d.name AS donor_name, bb.bank_name
        FROM blood_donation bd
        LEFT JOIN donor d ON bd.donor_id = d.donor_id
        LEFT JOIN blood_bank bb ON bd.bank_id = bb.bank_id
        ORDER BY bd.donation_id DESC
        LIMIT 6
      `),
      pool.query(`
        SELECT bb.bank_id, bb.bank_name, bb.city, COALESCE(SUM(bs.units_available), 0) AS total_units
        FROM blood_bank bb
        LEFT JOIN blood_stock bs ON bb.bank_id = bs.bank_id
        GROUP BY bb.bank_id, bb.bank_name, bb.city
        ORDER BY total_units DESC
      `),
      pool.query(`
        SELECT a.appointment_id, a.appointment_date, a.appointment_time, a.purpose, a.appointment_status,
               d.name AS donor_name, bb.bank_name
        FROM appointment a
        LEFT JOIN donor d ON a.donor_id = d.donor_id
        LEFT JOIN blood_bank bb ON a.bank_id = bb.bank_id
        ORDER BY a.appointment_date ASC, a.appointment_time ASC
        LIMIT 6
      `),
    ]);

    res.json({
      counts,
      stockByGroup,
      recentRequests,
      recentDonations,
      bankStocks,
      upcomingAppointments,
    });
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

router.get('/procedures/donors-by-blood-group', async (req, res) => {
  const bloodGroup = req.query.blood_group;
  if (!bloodGroup) return res.status(400).json({ error: 'blood_group query parameter is required' });
  try {
    const [resultSets] = await pool.query('CALL GetDonorsByBloodGroup(?)', [bloodGroup]);
    res.json(resultSets[0] || []);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

router.get('/procedures/donations-by-donor/:id', async (req, res) => {
  try {
    const [resultSets] = await pool.query('CALL GetDonationsByDonor(?)', [Number(req.params.id)]);
    res.json(resultSets[0] || []);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

router.get('/procedures/recipients-by-hospital/:id', async (req, res) => {
  try {
    const [resultSets] = await pool.query('CALL GetRecipientsByHospital(?)', [Number(req.params.id)]);
    res.json(resultSets[0] || []);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

router.get('/procedures/stock-by-bank/:id', async (req, res) => {
  try {
    const [resultSets] = await pool.query('CALL GetAvailableStockByBank(?)', [Number(req.params.id)]);
    res.json(resultSets[0] || []);
  } catch (err) {
    res.status(500).json({ error: err.sqlMessage || err.message });
  }
});

export default router;
