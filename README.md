# 🩺 GlucoSense - Smart Diabetes Management System

A full-stack diabetes management application with AI-powered glucose monitoring, predictions, meal/insulin recommendations, and doctor-patient communication.

## 🏗️ Tech Stack

- **Frontend:** React + Tailwind CSS v4 + Recharts + Vite
- **Backend:** Node.js + Express
- **Database:** MySQL
- **Auth:** JWT (JSON Web Tokens)
- **AI:** Custom engine (moving average, trend detection, anomaly detection)

## 📁 Project Structure

```
diabetes-manager/
├── backend/
│   ├── ai/
│   │   └── engine.js          # AI prediction & recommendation engine
│   ├── config/
│   │   └── db.js              # MySQL connection pool
│   ├── database/
│   │   └── schema.sql         # Database schema (reference)
│   ├── middleware/
│   │   └── auth.js            # JWT auth + role-based access
│   ├── routes/
│   │   ├── admin.js           # Admin routes
│   │   ├── auth.js            # Login/Signup routes
│   │   ├── device.js          # Device simulation (Dexcom G7)
│   │   ├── doctor.js          # Doctor routes
│   │   └── patient.js         # Patient routes
│   ├── uploads/               # Doctor document uploads
│   ├── .env                   # Environment variables
│   ├── package.json
│   ├── seed.js                # Database seeding script
│   └── server.js              # Express server entry
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── Navbar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── DoctorDashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PatientDashboard.jsx
│   │   │   └── Signup.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 🚀 How to Run

### Prerequisites

1. **Node.js** (v18+ recommended) - [Download](https://nodejs.org)
2. **MySQL** (v8.0+) - [Download](https://dev.mysql.com/downloads/)

### Step 1: Configure MySQL

1. Start your MySQL server
2. Open the `.env` file in `backend/` and set your MySQL credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=diabetes_manager
JWT_SECRET=diabetes_manager_super_secret_key_2024
PORT=5000
```

### Step 2: Seed the Database

```bash
cd backend
npm install       # (already done if you cloned fresh)
node seed.js
```

This creates the database, all tables, and sample data. You'll see:

```
--- Test Credentials ---
Admin:   admin@diabetes.com / admin123
Doctor:  doctor@diabetes.com / doctor123
Patient: patient@diabetes.com / patient123
------------------------
```

### Step 3: Start the Backend

```bash
cd backend
npm run dev
```

Backend runs on `http://localhost:5000`

### Step 4: Start the Frontend

```bash
cd frontend
npm install       # (already done if you cloned fresh)
npm run dev
```

Frontend runs on `http://localhost:3000`

### Step 5: Open in Browser

Go to `http://localhost:3000` and log in with any of the demo credentials above.

## 👥 User Roles & Features

### 🧑 Patient
- View real-time glucose readings
- Interactive glucose history chart with reference lines
- AI-powered glucose predictions (trend, confidence)
- Meal recommendations based on current glucose
- Insulin dose suggestions (**with safety warning**)
- Anomaly detection (statistical + threshold-based)
- Emergency alert button (sends to assigned doctor + simulated location)
- View alerts and doctor messages
- Simulate Dexcom G7 device readings

### 👨‍⚕️ Doctor
- View all assigned patients
- View patient glucose charts
- Receive patient alerts (hypo/hyper/emergency)
- Resolve alerts
- Send feedback messages to patients
- Pending verification screen (before admin approval)

### 🛠️ Admin
- System statistics overview
- Review doctor applications (view documents, reg number)
- Approve or reject doctors
- Manage all users (view, delete)
- View verified/pending/rejected doctor status

## 🔌 API Routes

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Register (patient or doctor) |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user profile |

### Patient
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/patient/glucose` | Get glucose readings |
| GET | `/api/patient/predictions` | Get AI predictions + meals + insulin |
| GET | `/api/patient/alerts` | Get alerts |
| POST | `/api/patient/emergency` | Send emergency alert |
| GET | `/api/patient/messages` | Get messages |

### Doctor
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/doctor/patients` | Get assigned patients |
| GET | `/api/doctor/patient/:id/glucose` | Get patient glucose data |
| GET | `/api/doctor/alerts` | Get alerts |
| PUT | `/api/doctor/alert/:id/resolve` | Resolve an alert |
| POST | `/api/doctor/message` | Send message to patient |

### Admin
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/admin/stats` | System statistics |
| GET | `/api/admin/users` | All users |
| GET | `/api/admin/doctor-applications` | Pending doctor applications |
| GET | `/api/admin/doctors` | All doctors |
| PUT | `/api/admin/verify-doctor/:id` | Approve/reject doctor |
| DELETE | `/api/admin/user/:id` | Delete user |
| PUT | `/api/admin/assign-doctor` | Assign doctor to patient |

### Device Simulation
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/device/simulate` | Simulate single glucose reading |
| POST | `/api/device/simulate-bulk` | Generate 24h of glucose data |

## 🤖 AI System

The AI engine (`backend/ai/engine.js`) provides:

1. **Glucose Prediction** - Moving average + trend slope analysis
2. **Anomaly Detection** - Threshold-based + statistical outlier detection (2σ)
3. **Meal Suggestions** - Context-aware based on glucose level (low/normal/high)
4. **Insulin Recommendations** - Correction factor calculation (1800/1500 rule)

## ⚠️ Safety Notice

All insulin suggestions include the mandatory warning:
> "⚠️ This is NOT medical advice. Always consult your doctor before adjusting insulin."

## 🗄️ Database Schema

6 tables with full foreign key relationships:
- `users` - All user accounts
- `patients` - Patient profiles (FK → users)
- `doctors` - Doctor profiles with verification (FK → users)
- `glucose_data` - Glucose readings (FK → patients)
- `alerts` - System alerts (FK → patients, doctors)
- `messages` - Doctor-patient messages (FK → users)
