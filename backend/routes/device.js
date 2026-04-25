const express = require('express');
const db = require('../config/db');
const { auth, requireRole } = require('../middleware/auth');
const ai = require('../ai/engine');

const router = express.Router();

// Simulate Dexcom G7 device data push
router.post('/simulate', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT * FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const patient = patients[0];

    // Generate realistic glucose value (70-180 normal, with occasional spikes)
    const baseGlucose = 100 + Math.sin(Date.now() / 100000) * 30;
    const noise = (Math.random() - 0.5) * 40;
    const spike = Math.random() > 0.85 ? (Math.random() > 0.5 ? 60 : -30) : 0;
    const value = Math.round(Math.max(40, Math.min(350, baseGlucose + noise + spike)));

    // Store reading
    await db.query(
      'INSERT INTO glucose_data (patient_id, value, source) VALUES (?, ?, ?)',
      [patient.id, value, 'dexcom_g7_sim']
    );

    // Check for alert conditions
    const alertInfo = ai.getAlertType(value);
    if (alertInfo) {
      await db.query(
        'INSERT INTO alerts (patient_id, doctor_id, type, message, severity) VALUES (?, ?, ?, ?, ?)',
        [patient.id, patient.assigned_doctor_id, alertInfo.type, alertInfo.message, alertInfo.severity]
      );
    }

    res.json({ value, unit: 'mg/dL', source: 'dexcom_g7_sim', alert: alertInfo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Bulk simulate (generate multiple readings at once for demo)
router.post('/simulate-bulk', auth, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await db.query('SELECT * FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const patient = patients[0];
    const count = Math.min(parseInt(req.body.count) || 24, 100);
    const readings = [];

    for (let i = 0; i < count; i++) {
      const hoursAgo = count - i;
      const time = new Date(Date.now() - hoursAgo * 3600000);

      // Simulate daily glucose pattern
      const hour = time.getHours();
      let base = 95;
      if (hour >= 7 && hour <= 9) base = 130; // breakfast spike
      if (hour >= 12 && hour <= 14) base = 140; // lunch spike
      if (hour >= 18 && hour <= 20) base = 135; // dinner spike
      if (hour >= 2 && hour <= 5) base = 85; // dawn phenomenon

      const noise = (Math.random() - 0.5) * 30;
      const value = Math.round(Math.max(50, Math.min(300, base + noise)));

      await db.query(
        'INSERT INTO glucose_data (patient_id, value, source, recorded_at) VALUES (?, ?, ?, ?)',
        [patient.id, value, 'dexcom_g7_sim', time]
      );

      const alertInfo = ai.getAlertType(value);
      if (alertInfo && alertInfo.severity === 'critical') {
        await db.query(
          'INSERT INTO alerts (patient_id, doctor_id, type, message, severity, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [patient.id, patient.assigned_doctor_id, alertInfo.type, alertInfo.message, alertInfo.severity, time]
        );
      }

      readings.push({ value, time: time.toISOString() });
    }

    res.json({ count: readings.length, readings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
