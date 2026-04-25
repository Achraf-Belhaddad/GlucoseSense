const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  console.log('Connected to MySQL. Creating database and tables...');

  // Create database
  await connection.query('CREATE DATABASE IF NOT EXISTS diabetes_manager');
  await connection.query('USE diabetes_manager');

  // Drop tables in correct order (foreign key constraints)
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  await connection.query('DROP TABLE IF EXISTS messages, alerts, glucose_data, doctors, patients, users');
  await connection.query('SET FOREIGN_KEY_CHECKS = 1');

  // Create tables
  await connection.query(`
    CREATE TABLE users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(100) NOT NULL,
      role ENUM('patient', 'doctor', 'admin') NOT NULL DEFAULT 'patient',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await connection.query(`
    CREATE TABLE patients (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL UNIQUE,
      date_of_birth DATE,
      diabetes_type ENUM('type1', 'type2', 'gestational') DEFAULT 'type2',
      assigned_doctor_id INT DEFAULT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE doctors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL UNIQUE,
      specialty VARCHAR(100) DEFAULT 'Endocrinology',
      medical_reg_number VARCHAR(100),
      diploma_path VARCHAR(500),
      id_card_path VARCHAR(500),
      verified TINYINT(1) DEFAULT 0,
      rejected TINYINT(1) DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE glucose_data (
      id INT AUTO_INCREMENT PRIMARY KEY,
      patient_id INT NOT NULL,
      value DECIMAL(5,1) NOT NULL,
      unit VARCHAR(10) DEFAULT 'mg/dL',
      source VARCHAR(50) DEFAULT 'dexcom_g7_sim',
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE alerts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      patient_id INT NOT NULL,
      doctor_id INT DEFAULT NULL,
      type ENUM('hypo', 'hyper', 'emergency', 'info') NOT NULL,
      message TEXT NOT NULL,
      severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
      resolved TINYINT(1) DEFAULT 0,
      location_lat DECIMAL(10,7) DEFAULT NULL,
      location_lng DECIMAL(10,7) DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
    )
  `);

  await connection.query(`
    CREATE TABLE messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('Tables created successfully.');

  // Seed data
  const adminPassword = await bcrypt.hash('admin123', 10);
  const doctorPassword = await bcrypt.hash('doctor123', 10);
  const patientPassword = await bcrypt.hash('patient123', 10);

  // Create admin
  await connection.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
    ['admin@diabetes.com', adminPassword, 'System Admin', 'admin']
  );

  // Create doctor
  const [doctorUser] = await connection.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
    ['doctor@diabetes.com', doctorPassword, 'Dr. Sarah Chen', 'doctor']
  );
  const [doctorRow] = await connection.query(
    'INSERT INTO doctors (user_id, specialty, medical_reg_number, verified) VALUES (?, ?, ?, ?)',
    [doctorUser.insertId, 'Endocrinology', 'MED-2024-001', 1]
  );

  // Create patient
  const [patientUser] = await connection.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
    ['patient@diabetes.com', patientPassword, 'John Doe', 'patient']
  );
  await connection.query(
    'INSERT INTO patients (user_id, diabetes_type, assigned_doctor_id) VALUES (?, ?, ?)',
    [patientUser.insertId, 'type2', doctorRow.insertId]
  );

  // Create second patient (unassigned)
  const [patient2User] = await connection.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
    ['jane@diabetes.com', patientPassword, 'Jane Smith', 'patient']
  );
  await connection.query(
    'INSERT INTO patients (user_id, diabetes_type) VALUES (?, ?)',
    [patient2User.insertId, 'type1']
  );

  // Create unverified doctor
  const [unverifiedDoc] = await connection.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
    ['newdoc@diabetes.com', doctorPassword, 'Dr. Mike Johnson', 'doctor']
  );
  await connection.query(
    'INSERT INTO doctors (user_id, specialty, medical_reg_number, verified) VALUES (?, ?, ?, ?)',
    [unverifiedDoc.insertId, 'Internal Medicine', 'MED-2024-002', 0]
  );

  // Generate sample glucose data for patient 1 (48 hours of data)
  const patientId = 1;
  for (let i = 48; i >= 0; i--) {
    const time = new Date(Date.now() - i * 3600000);
    const hour = time.getHours();

    let base = 95;
    if (hour >= 7 && hour <= 9) base = 130;
    if (hour >= 12 && hour <= 14) base = 140;
    if (hour >= 18 && hour <= 20) base = 135;
    if (hour >= 2 && hour <= 5) base = 85;

    const noise = (Math.random() - 0.5) * 25;
    const value = Math.round(Math.max(55, Math.min(280, base + noise)));

    await connection.query(
      'INSERT INTO glucose_data (patient_id, value, source, recorded_at) VALUES (?, ?, ?, ?)',
      [patientId, value, 'dexcom_g7_sim', time]
    );
  }

  // Create some sample alerts
  await connection.query(
    'INSERT INTO alerts (patient_id, doctor_id, type, message, severity) VALUES (?, ?, ?, ?, ?)',
    [1, 1, 'hyper', 'WARNING: High blood sugar (210 mg/dL). Consider correction insulin.', 'high']
  );
  await connection.query(
    'INSERT INTO alerts (patient_id, doctor_id, type, message, severity, resolved) VALUES (?, ?, ?, ?, ?, ?)',
    [1, 1, 'info', 'NOTICE: Glucose slightly elevated (155 mg/dL). Monitor closely.', 'medium', 1]
  );

  // Sample message
  await connection.query(
    'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
    [doctorUser.insertId, patientUser.insertId, 'Hi John, I noticed some elevated readings. Please keep monitoring and avoid sugary snacks in the evening.']
  );

  console.log('Seed data inserted successfully!');
  console.log('\n--- Test Credentials ---');
  console.log('Admin:   admin@diabetes.com / admin123');
  console.log('Doctor:  doctor@diabetes.com / doctor123');
  console.log('Patient: patient@diabetes.com / patient123');
  console.log('------------------------\n');

  await connection.end();
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
