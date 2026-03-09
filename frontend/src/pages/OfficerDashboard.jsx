import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { LogOut, Activity, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

export default function OfficerDashboard() {
  const { user, logout } = useAuth();
  const [sakhis, setSakhis] = useState([]);
  const [problems, setProblems] = useState([]);
  const [tab, setTab] = useState('sakhis'); // 'sakhis' | 'problems' | 'broadcast'
  const [broadcastMsg, setBroadcastMsg] = useState('');

  useEffect(() => {
    fetchSakhis();
    fetchProblems();
  }, []);

  const fetchSakhis = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/officer/sakhis');
      setSakhis(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProblems = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/officer/problems');
      setProblems(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMsg) return;
    try {
      const { data } = await axios.post('http://localhost:5000/api/officer/broadcast', { message: broadcastMsg });
      alert(data.message);
      setBroadcastMsg('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send broadcast');
    }
  };

  return (
    <div className="app-container">
      <header className="glass-header">
        <div>
          <h2 style={{ color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.2rem' }}>
            <Activity color="var(--primary)" /> Block: {user.block}
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Officer Dashboard</span>
        </div>
        <button onClick={logout} className="btn-primary" style={{ padding: '0.5rem 1rem', background: 'var(--danger)' }}>
          <LogOut size={16} /> Logout
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '1rem', gap: '0.5rem' }}>
        <button className={`btn-primary ${tab === 'sakhis' ? '' : 'outline'}`} onClick={() => setTab('sakhis')} style={{ background: tab === 'sakhis' ? 'var(--primary)' : 'var(--surface)', color: tab === 'sakhis' ? 'white' : 'var(--text-main)', border: '1px solid var(--border)', boxShadow: 'none', padding: '0.5rem', fontSize: '0.9rem' }}>
          Monitor
        </button>
        <button className={`btn-primary ${tab === 'problems' ? '' : 'outline'}`} onClick={() => setTab('problems')} style={{ background: tab === 'problems' ? 'var(--danger)' : 'var(--surface)', color: tab === 'problems' ? 'white' : 'var(--text-main)', border: '1px solid var(--border)', boxShadow: 'none', padding: '0.5rem', fontSize: '0.9rem' }}>
          Alerts <span style={{ background: 'white', color: 'var(--danger)', borderRadius: '50%', padding: '0.1rem 0.4rem', fontSize: '0.7rem' }}>{problems.length}</span>
        </button>
        <button className={`btn-primary ${tab === 'broadcast' ? '' : 'outline'}`} onClick={() => setTab('broadcast')} style={{ background: tab === 'broadcast' ? 'var(--secondary)' : 'var(--surface)', color: tab === 'broadcast' ? 'white' : 'var(--text-main)', border: '1px solid var(--border)', boxShadow: 'none', padding: '0.5rem', fontSize: '0.9rem' }}>
          Broadcast
        </button>
      </div>

      <main style={{ padding: '1rem' }} className="animate-fade-in">
        {tab === 'sakhis' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {sakhis.map(sakhi => (
              <div key={sakhi._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-main)' }}>{sakhi.name}</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Village: {sakhi.village} | {sakhi.phone_number}</p>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--success-light)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-lg)' }}>
                  <h2 style={{ margin: 0, color: 'var(--primary-dark)' }}>{sakhi.totalVisits}</h2>
                  <span style={{ fontSize: '0.7rem', color: 'var(--primary)' }}>VISITS</span>
                </div>
              </div>
            ))}
            {sakhis.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No Sakhis assigned to this block yet.</p>}
          </div>
        )}

        {tab === 'problems' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {problems.map(prob => (
              <div key={prob._id} className="card" style={{ borderLeft: '4px solid var(--danger)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 'bold', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldAlert size={16} /> {prob.problem_category}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(prob.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p style={{ margin: 0, fontWeight: '500' }}>Farmer: {prob.farmer_id?.name || 'Unknown'}</p>
                <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Reported by: Sakhi {prob.sakhi_id?.name || 'Unknown'}</p>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button style={{ color: 'var(--primary)', background: 'var(--success-light)', padding: '0.3rem 0.8rem', borderRadius: 'var(--radius-full)', fontWeight: 'bold', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle size={14} /> Mark Resolved
                  </button>
                </div>
              </div>
            ))}
            {problems.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No pending problems.</p>}
          </div>
        )}
        {tab === 'broadcast' && (
          <form className="card animate-fade-in" onSubmit={handleBroadcast}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--secondary)' }}>Broadcast SMS to Sakhis</h3>
            <label className="label">Message Content</label>
            <textarea 
              className="input-field" 
              style={{ marginBottom: '1rem', height: '100px', resize: 'vertical' }} 
              placeholder="e.g. Weather alert: Please advise farmers to delay sowing by 2 days."
              required 
              value={broadcastMsg} 
              onChange={e => setBroadcastMsg(e.target.value)} 
            />
            
            <button className="btn-primary" style={{ width: '100%', background: 'var(--secondary)' }}>Send to all block sakhis</button>
            <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>* Note: This will trigger real SMS messages if Twilio is configured in your .env</p>
          </form>
        )}
      </main>
    </div>
  );
}
