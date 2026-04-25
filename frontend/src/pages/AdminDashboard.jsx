import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [allDoctors, setAllDoctors] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, usersRes, appsRes, docsRes] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/users'),
        axios.get('/api/admin/doctor-applications'),
        axios.get('/api/admin/doctors')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setApplications(appsRes.data);
      setAllDoctors(docsRes.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDoctorAction = async (doctorId, action) => {
    setActionLoading(doctorId);
    try {
      await axios.put(`/api/admin/verify-doctor/${doctorId}`, { action });
      await fetchData();
    } catch (err) {
      console.error(err);
    }
    setActionLoading(null);
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await axios.delete(`/api/admin/user/${userId}`);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'doctors', label: '👨‍⚕️ Doctor Verification' },
    { id: 'users', label: '👥 Users' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-text-muted text-sm mt-1">System management and doctor verification</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="glass-card stat-card fade-in">
            <div className="stat-value text-primary-light">{stats.totalUsers}</div>
            <div className="stat-label">Total Users</div>
          </div>
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="stat-value text-accent-light">{stats.totalPatients}</div>
            <div className="stat-label">Patients</div>
          </div>
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="stat-value text-success">
              {stats.verifiedDoctors}
              <span className="text-lg text-text-muted">/{stats.totalDoctors}</span>
            </div>
            <div className="stat-label">Verified Doctors</div>
          </div>
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.3s' }}>
            <div className="stat-value text-warning">{stats.pendingDoctors}</div>
            <div className="stat-label">Pending Applications</div>
          </div>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="stat-value text-primary-light">{stats.totalReadings}</div>
            <div className="stat-label">Glucose Readings</div>
          </div>
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.5s' }}>
            <div className="stat-value text-danger">{stats.unresolvedAlerts}</div>
            <div className="stat-label">Unresolved Alerts</div>
          </div>
          <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.6s' }}>
            <div className="stat-value text-success">{stats.totalAlerts - stats.unresolvedAlerts}</div>
            <div className="stat-label">Resolved Alerts</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6">
        {tabs.map(tab => (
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

      {/* Doctor Verification */}
      {activeTab === 'doctors' && (
        <div className="space-y-6 fade-in">
          {/* Pending Applications */}
          <div>
            <h3 className="text-lg font-semibold mb-4">⏳ Pending Applications</h3>
            {applications.length === 0 ? (
              <div className="glass-card text-center py-8 text-text-muted">
                <p className="text-3xl mb-2">✅</p>
                <p>No pending applications</p>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map(doc => (
                  <div key={doc.id} className="glass-card border-warning/20">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-warning to-orange-500 flex items-center justify-center text-white font-bold text-lg">
                          {doc.name?.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-semibold">{doc.name}</h4>
                          <p className="text-sm text-text-muted">{doc.email}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="badge badge-info">{doc.specialty}</span>
                            <span className="text-xs text-text-muted">Reg: {doc.medical_reg_number}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-2 text-xs text-text-muted">
                            {doc.diploma_path && (
                              <a href={`/uploads/${doc.diploma_path}`} target="_blank" rel="noreferrer"
                                className="text-primary-light hover:underline">📄 Diploma</a>
                            )}
                            {doc.id_card_path && (
                              <a href={`/uploads/${doc.id_card_path}`} target="_blank" rel="noreferrer"
                                className="text-primary-light hover:underline">🪪 ID Card</a>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDoctorAction(doc.id, 'approve')}
                          disabled={actionLoading === doc.id}
                          className="btn btn-success text-sm"
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => handleDoctorAction(doc.id, 'reject')}
                          disabled={actionLoading === doc.id}
                          className="btn btn-danger text-sm"
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* All Doctors */}
          <div>
            <h3 className="text-lg font-semibold mb-4">👨‍⚕️ All Doctors</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-glass-border">
                    <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Name</th>
                    <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Email</th>
                    <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Specialty</th>
                    <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Reg #</th>
                    <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {allDoctors.map(doc => (
                    <tr key={doc.id} className="border-b border-glass-border/30 hover:bg-surface-light/30">
                      <td className="py-3 px-4 text-sm font-medium">{doc.name}</td>
                      <td className="py-3 px-4 text-sm text-text-muted">{doc.email}</td>
                      <td className="py-3 px-4 text-sm">{doc.specialty}</td>
                      <td className="py-3 px-4 text-sm text-text-muted">{doc.medical_reg_number}</td>
                      <td className="py-3 px-4">
                        {doc.verified ? (
                          <span className="badge badge-success">✓ Verified</span>
                        ) : doc.rejected ? (
                          <span className="badge badge-danger">✕ Rejected</span>
                        ) : (
                          <span className="badge badge-warning">⏳ Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Users */}
      {activeTab === 'users' && (
        <div className="fade-in">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-glass-border">
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">ID</th>
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Name</th>
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Email</th>
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Role</th>
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Joined</th>
                  <th className="text-left py-3 px-4 text-sm text-text-muted font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-glass-border/30 hover:bg-surface-light/30">
                    <td className="py-3 px-4 text-sm text-text-muted">{u.id}</td>
                    <td className="py-3 px-4 text-sm font-medium">{u.name}</td>
                    <td className="py-3 px-4 text-sm text-text-muted">{u.email}</td>
                    <td className="py-3 px-4">
                      <span className={`badge ${
                        u.role === 'admin' ? 'badge-warning' :
                        u.role === 'doctor' ? 'badge-success' : 'badge-info'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-text-muted">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {u.role !== 'admin' && (
                        <button onClick={() => deleteUser(u.id)} className="btn btn-danger text-xs py-1 px-3">
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="glass-card fade-in text-center py-8">
          <div className="text-5xl mb-4">🏥</div>
          <h3 className="text-xl font-bold gradient-text mb-2">System Overview</h3>
          <p className="text-text-muted max-w-md mx-auto">
            Welcome to the GlucoSense admin panel. Use the tabs above to manage doctors and users.
            {stats?.pendingDoctors > 0 && (
              <span className="block mt-3 text-warning font-semibold">
                ⚠️ You have {stats.pendingDoctors} pending doctor application(s) to review!
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
