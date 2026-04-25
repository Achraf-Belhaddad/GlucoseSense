import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, AreaChart, Area } from 'recharts';

export default function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientGlucose, setPatientGlucose] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('patients');

  const fetchData = useCallback(async () => {
    try {
      const [patientsRes, alertsRes] = await Promise.all([
        axios.get('/api/doctor/patients'),
        axios.get('/api/doctor/alerts')
      ]);
      setPatients(patientsRes.data);
      setAlerts(alertsRes.data);
    } catch (err) {
      if (err.response?.status === 403) {
        setError('Your account is pending verification. Please wait for admin approval.');
      } else {
        setError('Error loading data');
      }
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const viewPatientGlucose = async (patient) => {
    setSelectedPatient(patient);
    try {
      const res = await axios.get(`/api/doctor/patient/${patient.id}/glucose?limit=50`);
      setPatientGlucose(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const resolveAlert = async (alertId) => {
    try {
      await axios.put(`/api/doctor/alert/${alertId}/resolve`);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!selectedPatient || !messageText.trim()) return;
    try {
      await axios.post('/api/doctor/message', {
        patientUserId: selectedPatient.user_id,
        content: messageText
      });
      setMessageText('');
      setMessageSent(true);
      setTimeout(() => setMessageSent(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const chartData = [...patientGlucose].reverse().map(r => ({
    time: new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    value: parseFloat(r.value)
  }));

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="glass-card text-center max-w-lg mx-auto">
          <div className="text-5xl mb-4">⏳</div>
          <h2 className="text-xl font-bold text-warning mb-2">Account Pending</h2>
          <p className="text-text-muted">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Doctor Dashboard</h1>
        <p className="text-text-muted text-sm mt-1">Monitor and manage your patients</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-card stat-card fade-in">
          <div className="stat-value text-primary-light">{patients.length}</div>
          <div className="stat-label">Assigned Patients</div>
        </div>
        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="stat-value text-danger">{alerts.filter(a => !a.resolved).length}</div>
          <div className="stat-label">Active Alerts</div>
        </div>
        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="stat-value text-warning">
            {alerts.filter(a => a.type === 'emergency' && !a.resolved).length}
          </div>
          <div className="stat-label">Emergencies</div>
        </div>
        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="stat-value text-success">{alerts.filter(a => a.resolved).length}</div>
          <div className="stat-label">Resolved</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6">
        {[
          { id: 'patients', label: '👥 Patients' },
          { id: 'alerts', label: '🚨 Alerts' }
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-primary/20 text-primary-light border border-primary/30'
                : 'text-text-muted hover:text-text hover:bg-surface-light/50'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'patients' && (
        <div className="grid lg:grid-cols-3 gap-6 fade-in">
          {/* Patient List */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">Your Patients</h3>
            {patients.length === 0 ? (
              <div className="glass-card text-center py-8 text-text-muted">
                <p className="text-3xl mb-2">👥</p>
                <p className="text-sm">No patients assigned yet</p>
              </div>
            ) : (
              patients.map(p => (
                <button key={p.id} onClick={() => viewPatientGlucose(p)}
                  className={`glass-card w-full text-left cursor-pointer transition-all ${
                    selectedPatient?.id === p.id ? 'border-primary/50 bg-primary/5' : ''
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold">
                      {p.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="text-xs text-text-muted">{p.email}</p>
                      <span className="badge badge-info text-xs mt-1">{p.diabetes_type}</span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Patient Detail */}
          <div className="lg:col-span-2">
            {selectedPatient ? (
              <div className="space-y-4">
                <div className="glass-card">
                  <h3 className="text-lg font-semibold mb-1">{selectedPatient.name}'s Glucose Data</h3>
                  <p className="text-sm text-text-muted mb-4">{selectedPatient.email} • {selectedPatient.diabetes_type}</p>

                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="docGlucoseGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tick={{ fill: '#94a3b8' }} />
                        <YAxis domain={[40, 300]} stroke="#94a3b8" fontSize={11} tick={{ fill: '#94a3b8' }} />
                        <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(6,182,212,0.3)', borderRadius: '10px', color: '#f1f5f9' }} />
                        <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="5 5" />
                        <ReferenceLine y={140} stroke="#f59e0b" strokeDasharray="5 5" />
                        <Area type="monotone" dataKey="value" stroke="#06b6d4" fill="url(#docGlucoseGradient)" strokeWidth={2} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-text-muted text-center py-8">No glucose data for this patient</p>
                  )}
                </div>

                {/* Send Message */}
                <div className="glass-card">
                  <h4 className="font-semibold mb-3">💬 Send Feedback to {selectedPatient.name}</h4>
                  <div className="flex gap-2">
                    <input
                      className="input flex-1"
                      placeholder="Type your message..."
                      value={messageText}
                      onChange={e => setMessageText(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    />
                    <button onClick={sendMessage} className="btn btn-primary">Send</button>
                  </div>
                  {messageSent && (
                    <p className="text-success text-sm mt-2 fade-in">✅ Message sent successfully!</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-card text-center py-16 text-text-muted">
                <p className="text-4xl mb-3">👈</p>
                <p>Select a patient to view their data</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-3 fade-in">
          {alerts.length === 0 ? (
            <div className="glass-card text-center py-8 text-text-muted">
              <p className="text-4xl mb-3">✅</p>
              <p>No alerts at this time</p>
            </div>
          ) : (
            alerts.map(alert => (
              <div key={alert.id} className={`glass-card flex items-start gap-3 ${
                !alert.resolved && alert.severity === 'critical' ? 'border-danger/40 pulse-danger' :
                !alert.resolved && alert.severity === 'high' ? 'border-warning/30' : ''
              } ${alert.resolved ? 'opacity-50' : ''}`}>
                <span className="text-xl">
                  {alert.type === 'emergency' ? '🚨' : alert.type === 'hypo' ? '🔵' : '🔴'}
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-accent">{alert.patient_name}</span>
                    <span className={`badge ${
                      alert.severity === 'critical' ? 'badge-danger' :
                      alert.severity === 'high' ? 'badge-warning' : 'badge-info'
                    }`}>{alert.severity}</span>
                    {alert.resolved && <span className="badge badge-success">Resolved</span>}
                  </div>
                  <p className="text-sm">{alert.message}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-text-muted">{new Date(alert.created_at).toLocaleString()}</span>
                    {!alert.resolved && (
                      <button onClick={() => resolveAlert(alert.id)} className="btn btn-success text-xs py-1 px-3">
                        ✓ Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
