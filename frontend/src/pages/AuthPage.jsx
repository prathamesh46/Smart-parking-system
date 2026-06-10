import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, KeyRound, Sparkles } from 'lucide-react';

export default function AuthPage({ onAuthSuccess }) {
  const { login, register } = useAuth();
  
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user'); // 'user' or 'owner'

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isLoginTab) {
        await login(email, password);
      } else {
        await register(name, email, password, role);
      }
      onAuthSuccess();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade" style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 0'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '460px',
        width: '100%',
        padding: '40px',
        border: '1px solid var(--border-glass-glow)',
        textAlign: 'center'
      }}>
        
        {/* Decorative Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(139, 92, 246, 0.1)',
          border: '1px solid rgba(139, 92, 246, 0.25)',
          padding: '6px 14px',
          borderRadius: '20px',
          fontSize: '0.8rem',
          color: 'var(--accent-secondary)',
          marginBottom: '20px'
        }}>
          <Sparkles size={12} />
          <span>Smart Parking Driver Club</span>
        </div>

        {/* Title */}
        <h1 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-family-title)', marginBottom: '6px' }}>
          {isLoginTab ? 'Welcome Back' : 'Create Account'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '28px' }}>
          {isLoginTab ? 'Sign in to your Smart Parking account' : 'Join the Smart Parking System today'}
        </p>

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '12px',
          padding: '4px',
          marginBottom: '24px',
          border: '1px solid var(--border-glass)'
        }}>
          <button
            type="button"
            onClick={() => { setIsLoginTab(true); setError(null); }}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '8px',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: isLoginTab ? 'var(--accent-primary)' : 'transparent',
              color: isLoginTab ? '#fff' : 'var(--text-secondary)',
              transition: 'var(--transition-smooth)'
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsLoginTab(false); setError(null); }}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '8px',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: !isLoginTab ? 'var(--accent-primary)' : 'transparent',
              color: !isLoginTab ? '#fff' : 'var(--text-secondary)',
              transition: 'var(--transition-smooth)'
            }}
          >
            Register
          </button>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '14px' }}>

          {/* Name field (register only) */}
          {!isLoginTab && (
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '0 14px' }}>
              <User size={16} color="var(--text-secondary)" style={{ marginRight: '10px', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.9rem', padding: '12px 0', width: '100%', outline: 'none' }}
              />
            </div>
          )}

          {/* Email */}
          <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '0 14px' }}>
            <Mail size={16} color="var(--text-secondary)" style={{ marginRight: '10px', flexShrink: 0 }} />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.9rem', padding: '12px 0', width: '100%', outline: 'none' }}
            />
          </div>

          {/* Password */}
          <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '0 14px' }}>
            <Lock size={16} color="var(--text-secondary)" style={{ marginRight: '10px', flexShrink: 0 }} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.9rem', padding: '12px 0', width: '100%', outline: 'none' }}
            />
          </div>

          {/* Role selector (register only) */}
          {!isLoginTab && (
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '0 14px' }}>
              <User size={16} color="var(--text-secondary)" style={{ marginRight: '10px', flexShrink: 0 }} />
              <select
                value={role}
                onChange={e => setRole(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '0.9rem', padding: '12px 0', width: '100%', outline: 'none', cursor: 'pointer' }}
              >
                <option value="user" style={{ background: 'var(--bg-secondary)' }}>Driver / Parking User</option>
                <option value="owner" style={{ background: 'var(--bg-secondary)' }}>Parking Space Owner</option>
              </select>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div style={{
              padding: '10px 14px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '8px',
              color: '#fca5a5',
              fontSize: '0.82rem'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', padding: '12px', marginTop: '4px' }}
          >
            {submitting ? 'Connecting...' : (isLoginTab ? 'Login to Smart Parking' : 'Create Club Account')}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div style={{
          marginTop: '30px',
          padding: '16px',
          background: 'rgba(255,255,255,0.01)',
          border: '1px dashed var(--border-glass)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          textAlign: 'left'
        }}>
          <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <KeyRound size={12} /> Resume Demo Credentials:
          </div>
          <div>👤 User: <strong style={{ color: 'white' }}>demo@smartparking.com</strong> / password: <strong style={{ color: 'white' }}>demo123</strong></div>
          <div style={{ marginTop: '4px' }}>🔑 Admin: <strong style={{ color: 'white' }}>admin@smartparking.com</strong> / password: <strong style={{ color: 'white' }}>admin123</strong></div>
        </div>

      </div>
    </div>
  );
}
