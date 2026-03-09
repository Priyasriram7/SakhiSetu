import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Wifi, WifiOff, UploadCloud, LogOut, CheckCircle, Bug, Droplets, Sun, Wind, CloudRain, Save } from 'lucide-react';
import { saveVisitOffline, getPendingVisits, clearPendingVisits, saveAuthToken, requestSync } from '../offlineDB.js';

// ── Toast Component ──────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);
  const bg = type === 'success' ? '#16a34a' : type === 'warning' ? '#d97706' : '#dc2626';
  return (
    <div style={{
      position: 'fixed', bottom: '1.5rem', left: '50%', transform: 'translateX(-50%)',
      background: bg, color: 'white', padding: '0.75rem 1.5rem', borderRadius: '2rem',
      boxShadow: '0 4px 20px rgba(0,0,0,0.25)', zIndex: 9999,
      fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem',
      animation: 'fadeIn 0.3s ease'
    }}>
      {message}
    </div>
  );
}

export default function SakhiDashboard() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState({ totalFarmers: 0, visitsThisMonth: 0, pendingFarmers: 0, farmers: [] });
  const [pendingCount, setPendingCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState(null);

  // Visit Logging State
  const [activeTab, setActiveTab] = useState('home');
  const [visitForm, setVisitForm] = useState({ farmer_id: '', advice_given: [], problems_reported: [], schemes_explained: [], photo: null });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const refreshPendingCount = useCallback(async () => {
    const visits = await getPendingVisits();
    setPendingCount(visits.length);
  }, []);

  useEffect(() => {
    fetchDashboard();
    refreshPendingCount();

    // Persist auth token to IndexedDB so the Service Worker can use it for background sync
    const token = localStorage.getItem('token');
    if (token) saveAuthToken(token);

    const handleOnline = async () => {
      setIsOnline(true);
      // Try to trigger background sync automatically when we come back online
      await requestSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for background sync completion messages from the Service Worker
    const handleSWMessage = async (event) => {
      if (event.data?.type === 'SYNC_COMPLETE') {
        const count = event.data.syncedCount || 0;
        showToast(`✅ ${count} visit${count !== 1 ? 's' : ''} auto-synced!`, 'success');
        await clearPendingVisits();
        setPendingCount(0);
        fetchDashboard();
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSWMessage);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      navigator.serviceWorker?.removeEventListener('message', handleSWMessage);
    };
  }, [refreshPendingCount, showToast]);

  const fetchDashboard = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/sakhi/dashboard');
      setDashboard(data);
      localStorage.setItem('sakhi_dashboard', JSON.stringify(data));
    } catch (err) {
      const cached = localStorage.getItem('sakhi_dashboard');
      if (cached) setDashboard(JSON.parse(cached));
    }
  };

  // Manual sync fallback (for browsers without Background Sync API)
  const handleManualSync = async () => {
    const visits = await getPendingVisits();
    if (visits.length === 0) return showToast('No offline visits to sync', 'warning');
    setSyncing(true);
    try {
      const { data } = await axios.post('http://localhost:5000/api/sakhi/sync', { visits });
      await clearPendingVisits();
      setPendingCount(0);
      showToast(`✅ ${data.syncedCount} visit${data.syncedCount !== 1 ? 's' : ''} synced!`, 'success');
      fetchDashboard();
    } catch (err) {
      showToast('Sync failed — will retry automatically', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const toggleIcon = (field, value) => {
    setVisitForm(prev => {
      const arr = prev[field];
      return arr.includes(value)
        ? { ...prev, [field]: arr.filter(i => i !== value) }
        : { ...prev, [field]: [...arr, value] };
    });
  };

  const resetForm = () => setVisitForm({ farmer_id: '', advice_given: [], problems_reported: [], schemes_explained: [], photo: null });

  const submitVisit = async () => {
    if (!visitForm.farmer_id) return showToast('Please select a farmer', 'warning');

    const offlineData = {
      farmer_id: visitForm.farmer_id,
      visit_date: new Date().toISOString(),
      gps_location: { lat: 13.0827, lng: 80.2707 },
      advice_given: visitForm.advice_given,
      schemes_explained: visitForm.schemes_explained,
      problems_reported: visitForm.problems_reported,
    };

    if (isOnline) {
      try {
        const formData = new FormData();
        Object.entries({
          farmer_id: visitForm.farmer_id,
          visit_date: new Date().toISOString(),
          gps_location: JSON.stringify(offlineData.gps_location),
          advice_given: JSON.stringify(visitForm.advice_given),
          schemes_explained: JSON.stringify(visitForm.schemes_explained),
          problems_reported: JSON.stringify(visitForm.problems_reported),
        }).forEach(([k, v]) => formData.append(k, v));
        if (visitForm.photo) formData.append('photo', visitForm.photo);

        await axios.post('http://localhost:5000/api/sakhi/visit', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        showToast('✅ Visit logged! SMS sent to farmer.', 'success');
        fetchDashboard();
        setActiveTab('home');
        resetForm();
        return;
      } catch {
        // Online but server error — fall through to save offline
      }
    }

    // Offline path: save to IndexedDB and request background sync
    await saveVisitOffline(offlineData);
    await requestSync(); // Service Worker will upload when online
    await refreshPendingCount();
    showToast('📴 Saved offline — will auto-upload when online', 'warning');
    setActiveTab('home');
    resetForm();
  };

  return (
    <div className="app-container">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <header className="glass-header">
        <div>
          <h2 style={{ color: 'var(--primary-dark)', margin: 0 }}>Namaste, {user.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: isOnline ? 'var(--success)' : 'var(--danger)', marginTop: '4px' }}>
            {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
            {isOnline ? 'Online - Sync Ready' : 'Offline - Saving Locally'}
          </div>
        </div>
        <button onClick={logout} style={{ color: 'var(--text-muted)' }}>
          <LogOut size={20} />
        </button>
      </header>

      {/* Pending sync banner — shown when there are queued visits and device is online */}
      {pendingCount > 0 && isOnline && (
        <div style={{ background: '#fef3c7', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #fde68a' }}>
          <span style={{ fontSize: '0.85rem' }}>
            🔄 {pendingCount} visit{pendingCount !== 1 ? 's' : ''} waiting to sync
          </span>
          <button
            onClick={handleManualSync}
            className="btn-primary"
            disabled={syncing}
            style={{ padding: '0.35rem 0.9rem', background: '#d97706', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
          >
            <UploadCloud size={14} /> {syncing ? 'Syncing…' : 'Sync Now'}
          </button>
        </div>
      )}

      {/* Offline indicator banner — shown when offline and has pending */}
      {pendingCount > 0 && !isOnline && (
        <div style={{ background: '#fef3c7', padding: '0.75rem 1rem', borderBottom: '1px solid #fde68a', fontSize: '0.85rem', textAlign: 'center' }}>
          📴 {pendingCount} visit{pendingCount !== 1 ? 's' : ''} saved locally — will auto-upload when you go online
        </div>
      )}

      {activeTab === 'home' && (
        <main style={{ padding: '1rem' }} className="animate-fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="card" style={{ textAlign: 'center', background: 'var(--primary)', color: 'white' }}>
              <h1 style={{ fontSize: '2.5rem', margin: 0 }}>{dashboard.visitsThisMonth}</h1>
              <p style={{ margin: 0, opacity: 0.9 }}>Visits Done</p>
            </div>
            <div className="card" style={{ textAlign: 'center', background: 'var(--danger-light)', color: 'var(--danger)', borderColor: 'var(--danger)' }}>
              <h1 style={{ fontSize: '2.5rem', margin: 0 }}>{dashboard.pendingFarmers}</h1>
              <p style={{ margin: 0, opacity: 0.9 }}>Pending</p>
            </div>
          </div>

          <button className="btn-primary" style={{ width: '100%', marginBottom: '2rem', padding: '1rem', fontSize: '1.2rem' }} onClick={() => setActiveTab('log_visit')}>
            + Log New Visit
          </button>

          <h3 style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>My Assigned Farmers</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {dashboard.farmers?.map(f => (
              <div key={f._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0 }}>{f.name}</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.village} • {f.crop_type}</p>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {activeTab === 'log_visit' && (
        <main style={{ padding: '1rem' }} className="animate-fade-in">
          <button className="btn-primary outline" onClick={() => setActiveTab('home')} style={{ marginBottom: '1rem', background: 'transparent', color: 'var(--text-main)', padding: '0.5rem' }}>
            ← Back
          </button>

          <div className="card">
            <h3 style={{ color: 'var(--primary-dark)', marginBottom: '1rem' }}>Log Visit</h3>

            <label className="label">Select Farmer *</label>
            <select className="input-field" value={visitForm.farmer_id} onChange={e => setVisitForm({...visitForm, farmer_id: e.target.value})} style={{ marginBottom: '1.5rem' }}>
              <option value="">-- Choose Farmer --</option>
              {dashboard.farmers?.map(f => (
                <option key={f._id} value={f._id}>{f.name} ({f.village})</option>
              ))}
            </select>

            <h4 style={{ margin: '1rem 0 0.5rem 0' }}>Reported Problems</h4>
            <div className="icon-grid">
              {[['Pest Attack', <Bug />, 'Pests'], ['Drought', <Sun />, 'Drought'], ['Flood', <CloudRain />, 'Flood']].map(([val, icon, label]) => (
                <button key={val} type="button" className={`icon-btn ${visitForm.problems_reported.includes(val) ? 'selected' : ''}`} onClick={() => toggleIcon('problems_reported', val)}>
                  {icon} <span>{label}</span>
                </button>
              ))}
            </div>

            <h4 style={{ margin: '1.5rem 0 0.5rem 0' }}>Advice Given</h4>
            <div className="icon-grid">
              {[['Irrigation', <Droplets />, 'Water'], ['Fertilizer', <Wind />, 'Fertilizer'], ['Seeds', <CheckCircle />, 'Seeds']].map(([val, icon, label]) => (
                <button key={val} type="button" className={`icon-btn ${visitForm.advice_given.includes(val) ? 'selected' : ''}`} onClick={() => toggleIcon('advice_given', val)}>
                  {icon} <span>{label}</span>
                </button>
              ))}
            </div>

            <h4 style={{ margin: '1.5rem 0 0.5rem 0' }}>Schemes Explained</h4>
            <select className="input-field" onChange={e => !visitForm.schemes_explained.includes(e.target.value) && e.target.value && setVisitForm({...visitForm, schemes_explained: [...visitForm.schemes_explained, e.target.value]})}>
              <option value="">Select Scheme to add</option>
              <option value="PM-KISAN">PM-KISAN</option>
              <option value="PMFBY">PMFBY (Crop Insurance)</option>
              <option value="Soil Health Card">Soil Health Card</option>
            </select>
            {visitForm.schemes_explained.length > 0 && (
              <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {visitForm.schemes_explained.map(s => (
                  <span key={s} style={{ background: 'var(--primary-light)', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '1rem', fontSize: '0.8rem' }}>{s} ✕</span>
                ))}
              </div>
            )}

            <h4 style={{ margin: '1.5rem 0 0.5rem 0' }}>Upload Photo (Optional)</h4>
            <input
              type="file"
              accept="image/*"
              className="input-field"
              onChange={(e) => setVisitForm({...visitForm, photo: e.target.files[0]})}
            />
            {!isOnline && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>📷 Photos will be uploaded when you're back online</p>}

            <button onClick={submitVisit} className="btn-primary" style={{ width: '100%', marginTop: '2rem', padding: '1rem' }}>
              <Save size={20} /> {isOnline ? 'Submit Visit Record' : 'Save Offline'}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
