const express = require('express');
const db = require('../config/db');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all users
router.get('/users', auth, requireRole('admin'), async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get pending doctor applications
router.get('/doctor-applications', auth, requireRole('admin'), async (req, res) => {
  try {
    const [doctors] = await db.query(
      `SELECT d.*, u.name, u.email FROM doctors d 
       JOIN users u ON d.user_id = u.id 
       WHERE d.verified = 0 AND d.rejected = 0
       ORDER BY d.id DESC`
    );
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all doctors (verified and unverified)
router.get('/doctors', auth, requireRole('admin'), async (req, res) => {
  try {
    const [doctors] = await db.query(
      `SELECT d.*, u.name, u.email FROM doctors d 
       JOIN users u ON d.user_id = u.id 
       ORDER BY d.id DESC`
    );
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify doctor
router.put('/verify-doctor/:doctorId', auth, requireRole('admin'), async (req, res) => {
  try {
    const { action } = req.body; // 'approve' or 'reject'

    if (action === 'approve') {
      await db.query('UPDATE doctors SET verified = 1, rejected = 0 WHERE id = ?', [req.params.doctorId]);
    } else if (action === 'reject') {
      await db.query('UPDATE doctors SET verified = 0, rejected = 1 WHERE id = ?', [req.params.doctorId]);
    } else {
      return res.status(400).json({ error: 'Action must be approve or reject' });
    }

    res.json({ success: true, message: `Doctor ${action}d successfully` });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete user
router.delete('/user/:userId', auth, requireRole('admin'), async (req, res) => {
  try {
    // Don't allow deleting yourself
    if (parseInt(req.params.userId) === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete yourself' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [req.params.userId]);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// System stats
router.get('/stats', auth, requireRole('admin'), async (req, res) => {
  try {
    const [[{ totalUsers }]] = await db.query('SELECT COUNT(*) as totalUsers FROM users');
    const [[{ totalPatients }]] = await db.query('SELECT COUNT(*) as totalPatients FROM patients');
    const [[{ totalDoctors }]] = await db.query('SELECT COUNT(*) as totalDoctors FROM doctors');
    const [[{ verifiedDoctors }]] = await db.query('SELECT COUNT(*) as verifiedDoctors FROM doctors WHERE verified = 1');
    const [[{ pendingDoctors }]] = await db.query('SELECT COUNT(*) as pendingDoctors FROM doctors WHERE verified = 0 AND rejected = 0');
    const [[{ totalReadings }]] = await db.query('SELECT COUNT(*) as totalReadings FROM glucose_data');
    const [[{ totalAlerts }]] = await db.query('SELECT COUNT(*) as totalAlerts FROM alerts');
    const [[{ unresolvedAlerts }]] = await db.query('SELECT COUNT(*) as unresolvedAlerts FROM alerts WHERE resolved = 0');

    res.json({
      totalUsers,
      totalPatients,
      totalDoctors,
      verifiedDoctors,
      pendingDoctors,
      totalReadings,
      totalAlerts,
      unresolvedAlerts
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign doctor to patient
router.put('/assign-doctor', auth, requireRole('admin'), async (req, res) => {
  try {
    const { patientId, doctorId } = req.body;

    await db.query('UPDATE patients SET assigned_doctor_id = ? WHERE id = ?', [doctorId, patientId]);
    res.json({ success: true, message: 'Doctor assigned to patient' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
