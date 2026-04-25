const express = require('express');
const db = require('../config/db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get assigned patients
router.get('/patients', auth, requireRole('doctor'), async (req, res) => {
  try {
    const [doctors] = await db.query('SELECT * FROM doctors WHERE user_id = ?', [req.user.id]);
    if (doctors.length === 0) return res.status(404).json({ error: 'Doctor not found' });

    if (doctors[0].verified !== 1) {
      return res.status(403).json({ error: 'Doctor not verified yet' });
    }

    const doctor = doctors[0];

    const [patients] = await db.query(
      `SELECT p.*, u.name, u.email FROM patients p 
       JOIN users u ON p.user_id = u.id 
       WHERE p.assigned_doctor_id = ?`,
      [doctor.id]
    );

    res.json(patients);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get a patient's glucose data (doctor view)
router.get('/patient/:patientId/glucose', auth, requireRole('doctor'), async (req, res) => {
  try {
    const [doctors] = await db.query('SELECT * FROM doctors WHERE user_id = ?', [req.user.id]);
    if (doctors.length === 0 || doctors[0].verified !== 1) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const [patients] = await db.query(
      'SELECT * FROM patients WHERE id = ? AND assigned_doctor_id = ?',
      [req.params.patientId, doctors[0].id]
    );

    if (patients.length === 0) {
      return res.status(404).json({ error: 'Patient not found or not assigned to you' });
    }

    const limit = parseInt(req.query.limit) || 100;
    const [readings] = await db.query(
      'SELECT * FROM glucose_data WHERE patient_id = ? ORDER BY recorded_at DESC LIMIT ?',
      [req.params.patientId, limit]
    );

    res.json(readings);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get alerts for doctor
router.get('/alerts', auth, requireRole('doctor'), async (req, res) => {
  try {
    const [doctors] = await db.query('SELECT * FROM doctors WHERE user_id = ?', [req.user.id]);
    if (doctors.length === 0) return res.status(404).json({ error: 'Doctor not found' });

    const [alerts] = await db.query(
      `SELECT a.*, u.name as patient_name FROM alerts a 
       JOIN patients p ON a.patient_id = p.id 
       JOIN users u ON p.user_id = u.id 
       WHERE a.doctor_id = ? 
       ORDER BY a.created_at DESC LIMIT 50`,
      [doctors[0].id]
    );

    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Resolve an alert
router.put('/alert/:alertId/resolve', auth, requireRole('doctor'), async (req, res) => {
  try {
    const [doctors] = await db.query('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
    if (doctors.length === 0) return res.status(404).json({ error: 'Doctor not found' });

    await db.query(
      'UPDATE alerts SET resolved = 1 WHERE id = ? AND doctor_id = ?',
      [req.params.alertId, doctors[0].id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send message to patient
router.post('/message', auth, requireRole('doctor'), async (req, res) => {
  try {
    const { patientUserId, content } = req.body;

    if (!patientUserId || !content) {
      return res.status(400).json({ error: 'Patient ID and content are required' });
    }

    await db.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [req.user.id, patientUserId, content]
    );

    res.json({ success: true, message: 'Message sent' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
