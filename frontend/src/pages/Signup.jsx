import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Link } from 'react-router-dom';

export default function Signup() {
  const { signup } = useAuth();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'patient',
    diabetesType: 'type2', medicalRegNumber: ''
  });
  const [diploma, setDiploma] = useState(null);
  const [idCard, setIdCard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('email', form.email);
      formData.append('password', form.password);
      formData.append('role', form.role);

      if (form.role === 'patient') {
        formData.append('diabetesType', form.diabetesType);
      }

      if (form.role === 'doctor') {
        formData.append('medicalRegNumber', form.medicalRegNumber);
        if (diploma) formData.append('diploma', diploma);
        if (idCard) formData.append('idCard', idCard);
      }

      await signup(formData);
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-animated">
      <div className="w-full max-w-md fade-in">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4 shadow-lg shadow-primary/20">
            G
          </div>
          <h1 className="text-3xl font-bold gradient-text">Create Account</h1>
          <p className="text-text-muted mt-2">Join GlucoSense today</p>
        </div>

        <div className="glass-card">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="signup-name">Full Name</label>
              <input id="signup-name" name="name" className="input" placeholder="John Doe"
                value={form.name} onChange={handleChange} required />
            </div>

            <div>
              <label className="label" htmlFor="signup-email">Email</label>
              <input id="signup-email" name="email" type="email" className="input" placeholder="you@example.com"
                value={form.email} onChange={handleChange} required />
            </div>

            <div>
              <label className="label" htmlFor="signup-password">Password</label>
              <input id="signup-password" name="password" type="password" className="input" placeholder="Min 6 characters"
                value={form.password} onChange={handleChange} required minLength={6} />
            </div>

            <div>
              <label className="label" htmlFor="signup-role">I am a</label>
              <select id="signup-role" name="role" className="input" value={form.role} onChange={handleChange}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
              </select>
            </div>

            {form.role === 'patient' && (
              <div className="fade-in">
                <label className="label" htmlFor="signup-diabetes-type">Diabetes Type</label>
                <select id="signup-diabetes-type" name="diabetesType" className="input"
                  value={form.diabetesType} onChange={handleChange}>
                  <option value="type1">Type 1</option>
                  <option value="type2">Type 2</option>
                  <option value="gestational">Gestational</option>
                </select>
              </div>
            )}

            {form.role === 'doctor' && (
              <div className="space-y-4 fade-in">
                <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-accent text-sm">
                  ℹ️ Doctor accounts require admin verification before access.
                </div>

                <div>
                  <label className="label" htmlFor="signup-reg-number">Medical Registration Number</label>
                  <input id="signup-reg-number" name="medicalRegNumber" className="input"
                    placeholder="MED-XXXX-XXX" value={form.medicalRegNumber} onChange={handleChange} required />
                </div>

                <div>
                  <label className="label" htmlFor="signup-diploma">Diploma Upload</label>
                  <input id="signup-diploma" type="file" accept=".pdf,.jpg,.jpeg,.png"
                    className="input py-2 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-primary/20 file:text-primary-light file:px-4 file:py-1 file:text-sm file:font-medium file:cursor-pointer"
                    onChange={e => setDiploma(e.target.files[0])} />
                </div>

                <div>
                  <label className="label" htmlFor="signup-idcard">ID Card Upload</label>
                  <input id="signup-idcard" type="file" accept=".pdf,.jpg,.jpeg,.png"
                    className="input py-2 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-primary/20 file:text-primary-light file:px-4 file:py-1 file:text-sm file:font-medium file:cursor-pointer"
                    onChange={e => setIdCard(e.target.files[0])} />
                </div>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="btn btn-primary w-full justify-center py-3 text-base">
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Creating Account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-text-muted mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-light hover:text-primary font-medium">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
