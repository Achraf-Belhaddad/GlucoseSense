const express = require('express');
const db = require('../config/db');
const { auth, requireRole } = require('../middleware/auth');
const ai = require('../ai/engine');

const router = express.Router();

// Get glucose data for logged-in patient
router.get('/glucose', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const range = req.query.range || '24h';
    let timeCondition = '';
    
    if (range === '24h') timeCondition = 'recorded_at >= NOW() - INTERVAL 24 HOUR';
    else if (range === '7d') timeCondition = 'recorded_at >= NOW() - INTERVAL 7 DAY';
    else if (range === '3m') timeCondition = 'recorded_at >= NOW() - INTERVAL 3 MONTH';
    else timeCondition = '1=1';

    const [readings] = await db.query(
      `SELECT * FROM glucose_data WHERE patient_id = ? AND ${timeCondition} ORDER BY recorded_at ASC LIMIT 1000`,
      [patients[0].id]
    );

    res.json(readings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get AI predictions
router.get('/predictions', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT * FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const [readings] = await db.query(
      'SELECT * FROM glucose_data WHERE patient_id = ? ORDER BY recorded_at DESC LIMIT 20',
      [patients[0].id]
    );

    const prediction = ai.predictGlucose(readings.reverse());
    const anomalies = ai.detectAnomalies(readings);

    const latestValue = readings.length > 0 ? readings[readings.length - 1].value : 100;
    const meals = ai.suggestMeals(latestValue);
    const insulin = ai.suggestInsulin(latestValue, 70, patients[0].diabetes_type);

    res.json({ prediction, anomalies, meals, insulin });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get alerts for patient
router.get('/alerts', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const [alerts] = await db.query(
      'SELECT * FROM alerts WHERE patient_id = ? ORDER BY created_at DESC LIMIT 50',
      [patients[0].id]
    );

    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send emergency alert
router.post('/emergency', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT * FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const patient = patients[0];

    // Simulated location
    const lat = 48.8566 + (Math.random() - 0.5) * 0.1;
    const lng = 2.3522 + (Math.random() - 0.5) * 0.1;

    await db.query(
      'INSERT INTO alerts (patient_id, doctor_id, type, message, severity, location_lat, location_lng) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        patient.id,
        patient.assigned_doctor_id,
        'emergency',
        `EMERGENCY: Patient ${req.user.name} needs immediate assistance!`,
        'critical',
        lat,
        lng
      ]
    );

    res.json({ success: true, message: 'Emergency alert sent to your doctor', location: { lat, lng } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages
router.get('/messages', auth, requireRole('patient'), async (req, res) => {
  try {
    const [messages] = await db.query(
      `SELECT m.*, u.name as sender_name FROM messages m 
       JOIN users u ON m.sender_id = u.id 
       WHERE m.receiver_id = ? OR m.sender_id = ?
       ORDER BY m.created_at DESC LIMIT 50`,
      [req.user.id, req.user.id]
    );
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
