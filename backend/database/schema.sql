-- Diabetes Manager Database Schema

CREATE DATABASE IF NOT EXISTS diabetes_manager;
USE diabetes_manager;

-- Users table (shared auth for all roles)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role ENUM('patient', 'doctor', 'admin') NOT NULL DEFAULT 'patient',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Patients table
CREATE TABLE patients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  date_of_birth DATE,
  diabetes_type ENUM('type1', 'type2', 'gestational') DEFAULT 'type2',
  assigned_doctor_id INT DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Doctors table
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
);

-- Glucose data
CREATE TABLE glucose_data (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  value DECIMAL(5,1) NOT NULL,
  unit VARCHAR(10) DEFAULT 'mg/dL',
  source VARCHAR(50) DEFAULT 'dexcom_g7_sim',
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Alerts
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
);

-- Doctor messages / feedback
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_id INT NOT NULL,
  receiver_id INT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- SAMPLE DATA
-- ============================================

-- Admin user (password: admin123)
INSERT INTO users (email, password, name, role) VALUES
('admin@diabetes.com', '$2b$10$PLACEHOLDER_HASH_ADMIN', 'System Admin', 'admin');

-- Note: Passwords will be hashed by the app. Use the /signup route to create real users.
-- The seed script below handles proper hashing.
