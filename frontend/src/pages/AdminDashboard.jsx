import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Users, FilePlus, LogOut, BarChart3, Users2, Tractor } from 'lucide-react';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [stats, setStats] = useState({ totalSakhis: 0, totalVisits: 0, totalFarmers: 0 });
  const [view, setView] = useState('stats'); // 'stats' | 'register_officer' | 'register_sakhi'
  
  // Forms state
  const [formData, setFormData] = useState({ name: '', phone_number: '', district: '', block: '', village: '' });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/admin/dashboard');
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats');
    }
  };

  const handleRegister = async (e, type) => {
    e.preventDefault();
    try {
      await axios.post(`http://localhost:5000/api/admin/register-${type}`, formData);
      alert(`${type} registered successfully!`);
      setFormData({ name: '', phone_number: '', district: '', block: '', village: '' });
      fetchStats();
      setView('stats');
    } catch (error) {
      alert(error.response?.data?.message || 'Server error');
    }
  };

  return (
    <div className="app-container">
      <header className="glass-header">
        <h2 style={{ color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users color="var(--primary)" /> Admin Portal
        </h2>
        <button onClick={logout} className="btn-primary" style={{ padding: '0.5rem 1rem', background: 'var(--danger)' }}>
          <LogOut size={16} /> Logout
        </button>
      </header>

      <div style={{ padding: '1rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border)' }}>
        <button className={`btn-primary ${view === 'stats' ? '' : 'outline'}`} onClick={() => setView('stats')} style={{ background: view === 'stats' ? 'var(--primary)' : 'transparent', color: view === 'stats' ? 'white' : 'var(--text-main)', boxShadow: 'none' }}>Dashboard</button>
        <button className={`btn-primary ${view === 'register_officer' ? '' : 'outline'}`} onClick={() => setView('register_officer')} style={{ background: view === 'register_officer' ? 'var(--primary)' : 'transparent', color: view === 'register_officer' ? 'white' : 'var(--text-main)', boxShadow: 'none' }}>+ Officer</button>
        <button className={`btn-primary ${view === 'register_sakhi' ? '' : 'outline'}`} onClick={() => setView('register_sakhi')} style={{ background: view === 'register_sakhi' ? 'var(--primary)' : 'transparent', color: view === 'register_sakhi' ? 'white' : 'var(--text-main)', boxShadow: 'none' }}>+ Sakhi</button>
      </div>

      <main style={{ padding: '2rem' }} className="animate-fade-in">
        {view === 'stats' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: 'var(--success-light)', borderRadius: '50%' }}>
                <Users2 size={30} color="var(--primary)" />
              </div>
              <div>
                <p className="label" style={{ marginBottom: 0 }}>Active Sakhis</p>
                <h2 style={{ fontSize: '2rem', color: 'var(--primary-dark)' }}>{stats.totalSakhis}</h2>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: '#e0f2fe', borderRadius: '50%' }}>
                <Tractor size={30} color="var(--secondary)" />
              </div>
              <div>
                <p className="label" style={{ marginBottom: 0 }}>Registered Farmers</p>
                <h2 style={{ fontSize: '2rem', color: 'var(--text-main)' }}>{stats.totalFarmers}</h2>
              </div>
            </div>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: '#fef3c7', borderRadius: '50%' }}>
                <BarChart3 size={30} color="#d97706" />
              </div>
              <div>
                <p className="label" style={{ marginBottom: 0 }}>Total Visits Recorded</p>
                <h2 style={{ fontSize: '2rem', color: 'var(--text-main)' }}>{stats.totalVisits}</h2>
              </div>
            </div>
          </div>
        )}

        {view === 'register_officer' && (
          <form className="card animate-fade-in" onSubmit={(e) => handleRegister(e, 'officer')}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}><FilePlus size={20} inline /> New Block Officer</h3>
            <label className="label">Name</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            
            <label className="label">Phone Number</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} />
            
            <label className="label">District</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.district} onChange={e => setFormData({...formData, district: e.target.value})} />
            
            <label className="label">Block Assignment</label>
            <input className="input-field" style={{ marginBottom: '1.5rem' }} required value={formData.block} onChange={e => setFormData({...formData, block: e.target.value})} />
            
            <button className="btn-primary" style={{ width: '100%' }}>Register Officer</button>
          </form>
        )}

        {view === 'register_sakhi' && (
          <form className="card animate-fade-in" onSubmit={(e) => handleRegister(e, 'sakhi')}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}><FilePlus size={20} inline /> New Krishi Sakhi</h3>
            <label className="label">Name</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            
            <label className="label">Phone Number</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} />
            
            <label className="label">Block</label>
            <input className="input-field" style={{ marginBottom: '1rem' }} required value={formData.block} onChange={e => setFormData({...formData, block: e.target.value})} />
            
            <label className="label">Assigned Village</label>
            <input className="input-field" style={{ marginBottom: '1.5rem' }} required value={formData.village} onChange={e => setFormData({...formData, village: e.target.value})} />
            
            <button className="btn-primary" style={{ width: '100%' }}>Register Sakhi</button>
          </form>
        )}
      </main>
    </div>
  );
}
