const db = require('../config/db');
const ai = require('../ai/engine');

function startMonitoring() {
  console.log('🚀 Real-time Background Glucose Monitor Started...');
  
  setInterval(async () => {
    try {
      // Get all patients
      const [patients] = await db.query('SELECT * FROM patients');
      
      for (let patient of patients) {
        // Generate glucose
        const baseGlucose = 100 + Math.sin(Date.now() / 100000) * 30;
        const noise = (Math.random() - 0.5) * 40;
        const spike = Math.random() > 0.85 ? (Math.random() > 0.5 ? 60 : -30) : 0;
        const value = Math.round(Math.max(40, Math.min(350, baseGlucose + noise + spike)));

        // Insert reading
        const [result] = await db.query(
          'INSERT INTO glucose_data (patient_id, value, source) VALUES (?, ?, ?)',
          [patient.id, value, 'dexcom_g7_sim']
        );

        // Run AI Analysis immediately
        const alertInfo = ai.getAlertType(value);
        if (alertInfo) {
          // Create auto-generated alert
          await db.query(
            'INSERT INTO alerts (patient_id, doctor_id, type, message, severity, auto_generated) VALUES (?, ?, ?, ?, ?, 1)',
            [patient.id, patient.assigned_doctor_id, alertInfo.type, alertInfo.message, alertInfo.severity]
          );

          // Get patient info for logging
          const [users] = await db.query('SELECT name FROM users WHERE id = ?', [patient.user_id]);
          const patientName = users[0]?.name || 'Patient';

          console.log(`\n🚨 AI ALERT [Auto-Generated]`);
          console.log(`Patient: ${patientName} (ID: ${patient.id})`);
          console.log(`Glucose: ${value} mg/dL -> ${alertInfo.message}`);

          // Notify emergency contacts if severity is critical or high
          if (alertInfo.severity === 'critical' || alertInfo.severity === 'high') {
            const [contacts] = await db.query('SELECT name, phone FROM emergency_contacts WHERE patient_id = ?', [patient.id]);
            if (contacts.length > 0) {
              console.log('📞 NOTIFYING EMERGENCY CONTACTS:');
              contacts.forEach(c => {
                console.log(`   -> SMS to ${c.name} (${c.phone}): ${patientName} is having a glucose emergency!`);
              });
            }
          }
        }
      }
    } catch (err) {
      console.error('Monitor Error:', err);
    }
  }, 5000); // Every 5 seconds
}

module.exports = { startMonitoring };
