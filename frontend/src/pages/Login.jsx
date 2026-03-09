import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';

const ROLES = [
  {
    key: 'admin',
    label: 'Admin',
    sublabel: 'District Authority',
    emoji: '🏛️',
    gradient: 'linear-gradient(135deg, #dc2626, #f97316)',
    border: '#dc2626',
    shadow: 'rgba(220, 38, 38, 0.3)',
  },
  {
    key: 'officer',
    label: 'Block Officer',
    sublabel: 'Agriculture Officer',
    emoji: '📋',
    gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
    border: '#0ea5e9',
    shadow: 'rgba(14, 165, 233, 0.3)',
  },
  {
    key: 'sakhi',
    label: 'Krishi Sakhi',
    sublabel: 'Field Worker',
    emoji: '🌾',
    gradient: 'linear-gradient(135deg, #16a34a, #84cc16)',
    border: '#16a34a',
    shadow: 'rgba(22, 163, 74, 0.3)',
  },
];

export default function Login() {
  const [role, setRole]               = useState(null);
  const [step, setStep]               = useState(0);       // 0=role select, 1=credentials
  const [identifier, setIdentifier]   = useState('');
  const [password, setPassword]       = useState('');
  const [showPass, setShowPass]       = useState(false);
  const [usePhone, setUsePhone]       = useState(false);  // Sakhi toggle: phone vs username
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');

  const { login }  = useAuth();
  const navigate   = useNavigate();

  const selectedRole = ROLES.find(r => r.key === role);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(identifier.trim(), password);
      if (user.role === 'admin')   navigate('/admin');
      if (user.role === 'officer') navigate('/officer');
      if (user.role === 'sakhi')   navigate('/sakhi');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const identifierLabel = role === 'sakhi'
    ? (usePhone ? 'Mobile Number' : 'Username')
    : 'Username';

  const identifierPlaceholder = role === 'sakhi'
    ? (usePhone ? 'Registered mobile number' : 'Your username')
    : 'Your username';

  return (
    <div
      className="app-container"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(160deg, #f0fdf4 0%, #dcfce7 40%, #d1fae5 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '2rem 1.5rem',
      }}
    >
      {/* Header Logo */}
      <div className="animate-fade-in" style={{ textAlign: 'center', marginBottom: '2rem', marginTop: '1rem' }}>
        <img
          src="/logo.png"
          alt="SakhiSetu Logo"
          style={{
            width: '110px',
            height: '110px',
            borderRadius: '50%',
            objectFit: 'cover',
            boxShadow: '0 8px 32px rgba(22, 163, 74, 0.25)',
            border: '4px solid white',
            marginBottom: '1rem',
          }}
        />
        <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#14532d', letterSpacing: '-0.5px', margin: 0 }}>
          SakhiSetu
        </h1>
        <p style={{ color: '#4ade80', fontWeight: '600', fontSize: '0.9rem', marginTop: '4px', letterSpacing: '1px', textTransform: 'uppercase' }}>
          Empowering Krishi Sakhis
        </p>
      </div>

      {/* Content Card */}
      <div
        className="animate-fade-in"
        style={{
          background: 'white',
          borderRadius: '1.5rem',
          padding: '2rem',
          width: '100%',
          maxWidth: '420px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
        }}
      >
        {/* ── Step 0: Role Selection ─────────────────── */}
        {step === 0 && (
          <>
            <h2 style={{ textAlign: 'center', color: '#1a1a1a', marginBottom: '0.25rem', fontWeight: '700', fontSize: '1.2rem' }}>
              I am a...
            </h2>
            <p style={{ textAlign: 'center', color: '#94a3b8', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
              Select your role to get started
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.875rem' }}>
              {ROLES.map(r => (
                <button
                  key={r.key}
                  onClick={() => { setRole(r.key); setStep(1); setError(''); setIdentifier(''); setPassword(''); setUsePhone(false); }}
                  style={{
                    aspectRatio: '1 / 1',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    background: r.gradient,
                    border: 'none',
                    borderRadius: '1.25rem',
                    cursor: 'pointer',
                    boxShadow: `0 6px 20px ${r.shadow}`,
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    padding: '0.75rem 0.5rem',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 10px 28px ${r.shadow}`; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = `0 6px 20px ${r.shadow}`; }}
                >
                  <span style={{ fontSize: '2rem', lineHeight: 1 }}>{r.emoji}</span>
                  <span style={{ color: 'white', fontWeight: '700', fontSize: '0.75rem', textAlign: 'center', lineHeight: 1.2 }}>
                    {r.label}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.65rem', textAlign: 'center', lineHeight: 1.2 }}>
                    {r.sublabel}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ── Step 1: Login Form ─────────────────────── */}
        {step === 1 && selectedRole && (
          <>
            {/* Role badge + back */}
            <button
              onClick={() => setStep(0)}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                background: 'var(--surface-hover)', border: 'none', borderRadius: '999px',
                padding: '0.4rem 0.9rem', cursor: 'pointer', marginBottom: '1.5rem',
                fontSize: '0.85rem', color: 'var(--text-muted)', fontFamily: 'inherit',
              }}
            >
              ← Change Role
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem' }}>
              <div style={{ background: selectedRole.gradient, borderRadius: '12px', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>
                {selectedRole.emoji}
              </div>
              <div>
                <h3 style={{ margin: 0, fontWeight: '700', color: '#1a1a1a' }}>{selectedRole.label} Login</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8' }}>
                  {role === 'sakhi' ? 'Login with username or phone number' : 'Login with your username'}
                </p>
              </div>
            </div>

            {/* Sakhi dual-mode toggle */}
            {role === 'sakhi' && (
              <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '0.75rem', padding: '4px', marginBottom: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => { setUsePhone(false); setIdentifier(''); }}
                  style={{
                    flex: 1, padding: '0.5rem', border: 'none', borderRadius: '0.6rem', cursor: 'pointer',
                    fontWeight: '600', fontSize: '0.8rem', fontFamily: 'inherit',
                    background: !usePhone ? 'white' : 'transparent',
                    color: !usePhone ? selectedRole.border : '#94a3b8',
                    boxShadow: !usePhone ? '0 1px 4px rgba(0,0,0,0.12)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  👤 Username
                </button>
                <button
                  type="button"
                  onClick={() => { setUsePhone(true); setIdentifier(''); }}
                  style={{
                    flex: 1, padding: '0.5rem', border: 'none', borderRadius: '0.6rem', cursor: 'pointer',
                    fontWeight: '600', fontSize: '0.8rem', fontFamily: 'inherit',
                    background: usePhone ? 'white' : 'transparent',
                    color: usePhone ? selectedRole.border : '#94a3b8',
                    boxShadow: usePhone ? '0 1px 4px rgba(0,0,0,0.12)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  📱 Phone Number
                </button>
              </div>
            )}

            {error && (
              <div style={{ color: 'var(--danger)', marginBottom: '1rem', background: 'var(--danger-light)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.875rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="animate-fade-in">
              <label className="label">{identifierLabel}</label>
              <input
                type={usePhone ? 'tel' : 'text'}
                className="input-field"
                placeholder={identifierPlaceholder}
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                required
                style={{ marginBottom: '1rem' }}
              />

              <label className="label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: '3rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8',
                    display: 'flex', alignItems: 'center',
                  }}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
                style={{ width: '100%', marginTop: '1.5rem', padding: '0.875rem', background: selectedRole.gradient, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                {loading ? 'Logging in…' : <> Login <ArrowRight size={18} /> </>}
              </button>
            </form>
          </>
        )}
      </div>

      <p style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '2rem', textAlign: 'center' }}>
        SakhiSetu • Agriculture Department • 2025
      </p>
    </div>
  );
}
