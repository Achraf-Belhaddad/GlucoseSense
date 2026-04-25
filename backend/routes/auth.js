const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const db = require('../config/db');
const { auth } = require('../middleware/auth');
require('dotenv').config();

const router = express.Router();

// Multer config for doctor document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// SIGNUP
router.post('/signup', upload.fields([
  { name: 'diploma', maxCount: 1 },
  { name: 'idCard', maxCount: 1 }
]), async (req, res) => {
  try {
    const { email, password, name, role, diabetesType, medicalRegNumber } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const validRole = ['patient', 'doctor'].includes(role) ? role : 'patient';

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [email, hashedPassword, name, validRole]
    );

    const userId = result.insertId;

    if (validRole === 'patient') {
      await db.query(
        'INSERT INTO patients (user_id, diabetes_type) VALUES (?, ?)',
        [userId, diabetesType || 'type2']
      );
    }

    if (validRole === 'doctor') {
      const diplomaPath = req.files?.diploma?.[0]?.filename || null;
      const idCardPath = req.files?.idCard?.[0]?.filename || null;

      await db.query(
        'INSERT INTO doctors (user_id, medical_reg_number, diploma_path, id_card_path) VALUES (?, ?, ?, ?)',
        [userId, medicalRegNumber || '', diplomaPath, idCardPath]
      );
    }

    const token = jwt.sign(
      { id: userId, email, name, role: validRole },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: { id: userId, email, name, role: validRole } });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if doctor is verified
    let verified = true;
    if (user.role === 'doctor') {
      const [docs] = await db.query('SELECT verified, rejected FROM doctors WHERE user_id = ?', [user.id]);
      if (docs.length > 0) {
        verified = docs[0].verified === 1;
        if (docs[0].rejected === 1) {
          return res.status(403).json({ error: 'Your doctor application has been rejected' });
        }
      }
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        verified
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// GET current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = users[0];

    if (user.role === 'patient') {
      const [patients] = await db.query('SELECT * FROM patients WHERE user_id = ?', [user.id]);
      user.patient = patients[0] || null;
    }

    if (user.role === 'doctor') {
      const [doctors] = await db.query('SELECT * FROM doctors WHERE user_id = ?', [user.id]);
      user.doctor = doctors[0] || null;
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
