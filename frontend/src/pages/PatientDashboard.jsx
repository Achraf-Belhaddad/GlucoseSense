import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
);

export default function PatientDashboard() {
  const [glucose, setGlucose] = useState([]);
  const [predictions, setPredictions] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [chartRange, setChartRange] = useState('24h');
  const [emergencyLoading, setEmergencyLoading] = useState(false);
  const [emergencyResult, setEmergencyResult] = useState(null);
  const chartRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const [glucoseRes, predRes, alertRes, msgRes] = await Promise.all([
        axios.get(`/api/patient/glucose?range=${chartRange}`),
        axios.get('/api/patient/predictions'),
        axios.get('/api/patient/alerts'),
        axios.get('/api/patient/messages')
      ]);
      setGlucose(glucoseRes.data);
      setPredictions(predRes.data);
      setAlerts(alertRes.data);
      setMessages(msgRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  }, [chartRange]);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 3 seconds
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const sendEmergency = async () => {
    setEmergencyLoading(true);
    try {
      const res = await axios.post('/api/patient/emergency');
      setEmergencyResult(res.data);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
    setEmergencyLoading(false);
  };

  const latestGlucose = glucose.length > 0 ? parseFloat(glucose[glucose.length - 1]?.value) : null;
  
  const chartData = {
    labels: glucose.map(r => new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', day: chartRange !== '24h' ? 'numeric' : undefined, month: chartRange !== '24h' ? 'short' : undefined })),
    datasets: [
      {
        label: 'Glucose (mg/dL)',
        data: glucose.map(r => parseFloat(r.value)),
        borderColor: '#818cf8',
        backgroundColor: 'rgba(129, 140, 248, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: chartRange === '3m' ? 0 : 2,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: '#1e293b',
        titleColor: '#f1f5f9',
        bodyColor: '#f1f5f9',
        borderColor: 'rgba(99,102,241,0.3)',
        borderWidth: 1
      }
    },
    scales: {
      x: { grid: { color: '#334155', drawBorder: false }, ticks: { color: '#94a3b8' } },
      y: { 
        grid: { color: '#334155', drawBorder: false }, 
        ticks: { color: '#94a3b8' },
        min: 40,
        max: 300
      }
    }
  };

  const getGlucoseColor = (val) => {
    if (!val) return 'text-text-muted';
    if (val < 70) return 'text-red-400';
    if (val > 180) return 'text-red-400';
    if (val > 140) return 'text-yellow-400';
    return 'text-emerald-400';
  };

  const getGlucoseStatus = (val) => {
    if (!val) return 'No Data';
    if (val < 54) return 'CRITICAL LOW';
    if (val < 70) return 'Low';
    if (val > 250) return 'CRITICAL HIGH';
    if (val > 180) return 'High';
    if (val > 140) return 'Slightly High';
    return 'Normal';
  };

  const getTrendIcon = (trend) => {
    if (trend === 'rising') return '↗️';
    if (trend === 'falling') return '↘️';
    return '→';
  };

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'meals', label: '🍽️ Meals' },
    { id: 'insulin', label: '💉 Insulin' },
    { id: 'alerts', label: '🚨 Alerts' },
    { id: 'messages', label: '💬 Messages' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold">Patient Dashboard</h1>
          <p className="text-text-muted text-sm mt-1">Live auto-monitoring active 🟢</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={sendEmergency} disabled={emergencyLoading}
            className="btn btn-danger text-sm pulse-danger">
            🚨 Emergency
          </button>
        </div>
      </div>

      {emergencyResult && (
        <div className="mb-6 p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger fade-in">
          <p className="font-semibold">🚨 {emergencyResult.message}</p>
          <button onClick={() => setEmergencyResult(null)} className="text-xs underline mt-2 opacity-60">Dismiss</button>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-card stat-card fade-in">
          <div className={`stat-value ${getGlucoseColor(latestGlucose)}`}>
            {latestGlucose ?? '—'}
          </div>
          <div className="stat-label">Current Glucose (mg/dL)</div>
          <div className={`text-xs mt-1 font-semibold ${getGlucoseColor(latestGlucose)}`}>
            {getGlucoseStatus(latestGlucose)}
          </div>
        </div>

        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="stat-value text-primary-light">
            {predictions?.prediction?.predicted ?? '—'}
          </div>
          <div className="stat-label">Predicted Next (mg/dL)</div>
          <div className="text-xs mt-1">
            {predictions?.prediction?.trend && (
              <span>{getTrendIcon(predictions.prediction.trend)} {predictions.prediction.trend}</span>
            )}
          </div>
        </div>

        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="stat-value text-accent-light">
            {predictions?.prediction?.confidence ?? 0}%
          </div>
          <div className="stat-label">AI Confidence</div>
        </div>

        <div className="glass-card stat-card fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="stat-value text-warning">
            {alerts.filter(a => !a.resolved).length}
          </div>
          <div className="stat-label">Active Alerts</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-2">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-primary/20 text-primary-light border border-primary/30'
                : 'text-text-muted hover:text-text hover:bg-surface-light/50'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6 fade-in">
          {/* Glucose Chart */}
          <div className="glass-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">📈 Glucose History</h3>
              <div className="flex gap-2">
                {['24h', '7d', '3m'].map(range => (
                  <button key={range} onClick={() => setChartRange(range)}
                    className={`px-3 py-1 text-xs rounded-lg ${chartRange === range ? 'bg-primary text-white' : 'bg-surface-light text-text-muted'}`}>
                    {range === '24h' ? 'Last 24h' : range === '7d' ? 'Last 7 Days' : 'Last 3 Months'}
                  </button>
                ))}
              </div>
            </div>
            
            {glucose.length > 0 ? (
              <div style={{ height: '350px' }}>
                <Line data={chartData} options={chartOptions} />
              </div>
            ) : (
              <div className="text-center py-12 text-text-muted">
                <p className="text-4xl mb-3">📡</p>
                <p>Waiting for real-time data...</p>
              </div>
            )}
          </div>

          {/* Anomalies */}
          {predictions?.anomalies?.length > 0 && (
            <div className="glass-card">
              <h3 className="text-lg font-semibold mb-4">⚠️ Detected Anomalies</h3>
              <div className="space-y-2">
                {predictions.anomalies.slice(0, 5).map((a, i) => (
                  <div key={i} className={`flex items-center justify-between p-3 rounded-lg ${
                    a.severity === 'critical' ? 'bg-danger/10 border border-danger/20' : 'bg-warning/10 border border-warning/20'
                  }`}>
                    <div>
                      <span className={`font-semibold ${a.severity === 'critical' ? 'text-danger' : 'text-warning'}`}>
                        {a.value} mg/dL
                      </span>
                      <span className="text-text-muted text-sm ml-2">
                        {a.reasons.join(', ')}
                      </span>
                    </div>
                    <span className={`badge ${a.severity === 'critical' ? 'badge-danger' : 'badge-warning'}`}>
                      {a.severity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'meals' && predictions?.meals && (
        <div className="fade-in">
          <div className="glass-card mb-4">
            <div className={`text-lg font-semibold mb-2 ${
              predictions.meals.status === 'low' ? 'text-danger' :
              predictions.meals.status === 'high' ? 'text-danger' :
              predictions.meals.status === 'slightly_high' ? 'text-warning' : 'text-success'
            }`}>
              {predictions.meals.message}
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {predictions.meals.meals.map((meal, i) => (
              <div key={i} className="glass-card fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                <h4 className="font-semibold text-base mb-2">{meal.name}</h4>
                <div className="flex items-center gap-3 text-sm">
                  <span className="badge badge-info">🍞 {meal.carbs}g carbs</span>
                  <span className="badge badge-success">GI: {meal.gi}</span>
                </div>
                <p className="text-text-muted text-sm mt-2">{meal.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'insulin' && predictions?.insulin && (
        <div className="fade-in space-y-4">
          <div className="glass-card border-warning/30 bg-warning/5">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-bold text-warning text-lg">{predictions.insulin.warning}</p>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <h3 className="text-lg font-semibold mb-4">💉 Insulin Recommendation</h3>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-surface/50">
                <p className="text-sm text-text-muted">Current Glucose</p>
                <p className={`text-2xl font-bold ${getGlucoseColor(predictions.insulin.currentGlucose)}`}>
                  {predictions.insulin.currentGlucose} mg/dL
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface/50">
                <p className="text-sm text-text-muted">Target Glucose</p>
                <p className="text-2xl font-bold text-success">{predictions.insulin.targetGlucose} mg/dL</p>
              </div>
              <div className="p-4 rounded-xl bg-surface/50">
                <p className="text-sm text-text-muted">Suggested Dose</p>
                <p className="text-2xl font-bold text-primary-light">
                  {predictions.insulin.suggestedDose} units
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface/50">
                <p className="text-sm text-text-muted">Urgency</p>
                <span className={`badge ${
                  predictions.insulin.urgency === 'critical' ? 'badge-danger' :
                  predictions.insulin.urgency === 'medium' ? 'badge-warning' :
                  predictions.insulin.urgency === 'low' ? 'badge-info' : 'badge-success'
                }`}>
                  {predictions.insulin.urgency}
                </span>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
              <p className="text-sm">{predictions.insulin.action}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-3 fade-in">
          {alerts.length === 0 ? (
            <div className="glass-card text-center py-8 text-text-muted">
              <p className="text-4xl mb-3">✅</p>
              <p>No alerts. Everything looks good!</p>
            </div>
          ) : (
            alerts.map(alert => (
              <div key={alert.id} className={`glass-card flex items-start gap-3 ${
                !alert.resolved && alert.severity === 'critical' ? 'border-danger/40 pulse-danger' :
                !alert.resolved ? 'border-warning/30' : 'opacity-60'
              }`}>
                <span className="text-xl">
                  {alert.type === 'emergency' ? '🚨' : alert.type === 'hypo' ? '🔵' : alert.type === 'hyper' ? '🔴' : 'ℹ️'}
                </span>
                <div className="flex-1">
                  <p className="text-sm">{alert.message}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`badge ${
                      alert.severity === 'critical' ? 'badge-danger' :
                      alert.severity === 'high' ? 'badge-warning' : 'badge-info'
                    }`}>{alert.severity}</span>
                    <span className="text-xs text-text-muted">
                      {new Date(alert.created_at).toLocaleString()}
                    </span>
                    {alert.resolved ? <span className="badge badge-success">Resolved</span> : null}
                    {alert.auto_generated ? <span className="badge badge-info">Auto</span> : null}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="space-y-3 fade-in">
          {messages.length === 0 ? (
            <div className="glass-card text-center py-8 text-text-muted">
              <p className="text-4xl mb-3">💬</p>
              <p>No messages yet.</p>
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className="glass-card">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold text-sm text-primary-light">{msg.sender_name}</span>
                  <span className="text-xs text-text-muted">{new Date(msg.created_at).toLocaleString()}</span>
                </div>
                <p className="text-sm">{msg.content}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
