import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabels = {
    patient: '🧑 Patient',
    doctor: '👨‍⚕️ Doctor',
    admin: '🛠️ Admin'
  };

  return (
    <nav className="sticky top-0 z-50" style={{ background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(99, 102, 241, 0.15)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg">
              G
            </div>
            <span className="text-lg font-bold gradient-text">GlucoSense</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-light/50 text-sm">
              <span className="text-text-muted">{roleLabels[user?.role]}</span>
              <span className="text-text font-medium">{user?.name}</span>
            </div>
            <button onClick={handleLogout} className="btn btn-outline text-sm py-2 px-4">
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
