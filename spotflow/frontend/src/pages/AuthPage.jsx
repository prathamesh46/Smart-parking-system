// src/pages/AuthPage.jsx
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Lock, Mail, User, ArrowRight, AlertCircle } from 'lucide-react';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode,  setMode]    = useState('login'); // 'login' | 'register'
  const [name,  setName]    = useState('');
  const [email, setEmail]   = useState('');
  const [pass,  setPass]    = useState('');
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') await login(email, pass);
      else                  await register(name, email, pass);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(isAdmin = false) {
    setEmail(isAdmin ? 'admin@spotflow.com' : 'demo@spotflow.com');
    setPass(isAdmin ? 'admin123' : 'demo123');
    setMode('login');
  }

  return (
    <div style={{
      minHeight:'100vh',
      background:'var(--bg)',
      display:'flex',
      alignItems:'center',
      justifyContent:'center',
      padding:20,
      position:'relative',
      overflow:'hidden',
    }}>
      {/* BG glow */}
      <div style={{ position:'absolute', top:'20%', left:'10%', width:400, height:400, borderRadius:'50%', background:'rgba(0,212,255,0.04)', filter:'blur(80px)', pointerEvents:'none' }}/>
      <div style={{ position:'absolute', bottom:'20%', right:'10%', width:300, height:300, borderRadius:'50%', background:'rgba(139,92,246,0.04)', filter:'blur(60px)', pointerEvents:'none' }}/>

      <div style={{ width:'100%', maxWidth:400 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:36 }}>
          <div style={{ fontSize:40, marginBottom:10 }}>🚗</div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:24, fontWeight:700, color:'var(--text)', letterSpacing:'0.1em' }}>
            SpotFlow
          </div>
          <div style={{ fontSize:13, color:'var(--text2)', marginTop:4, fontFamily:'var(--font-mono)', letterSpacing:'0.05em', color:'var(--cyan)' }}>
            SMART PARKING PLATFORM
          </div>
        </div>

        {/* Card */}
        <div className="glass-strong" style={{ padding:32 }}>
          {/* Tabs */}
          <div style={{ display:'flex', background:'var(--surface)', borderRadius:10, padding:4, marginBottom:28 }}>
            {['login','register'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex:1, padding:'9px', borderRadius:8, border:'none',
                  cursor:'pointer', fontFamily:'var(--font-body)', fontWeight:600, fontSize:14,
                  background: mode === m ? 'var(--surface2)' : 'transparent',
                  color: mode === m ? 'var(--text)' : 'var(--text2)',
                  transition:'all 0.2s',
                  textTransform:'capitalize',
                }}
              >{m}</button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {mode === 'register' && (
              <div style={{ position:'relative' }}>
                <User size={15} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--text3)', pointerEvents:'none' }}/>
                <input className="input" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} style={{ paddingLeft:40 }} />
              </div>
            )}
            <div style={{ position:'relative' }}>
              <Mail size={15} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--text3)', pointerEvents:'none' }}/>
              <input className="input" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={{ paddingLeft:40 }} />
            </div>
            <div style={{ position:'relative' }}>
              <Lock size={15} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'var(--text3)', pointerEvents:'none' }}/>
              <input className="input" type="password" placeholder="Password" value={pass} onChange={e => setPass(e.target.value)} style={{ paddingLeft:40 }} />
            </div>

            {error && (
              <div style={{ display:'flex', alignItems:'center', gap:8, color:'var(--rose)', fontSize:13, padding:'8px 12px', background:'rgba(244,63,94,0.1)', borderRadius:8, border:'1px solid rgba(244,63,94,0.2)' }}>
                <AlertCircle size={14} />{error}
              </div>
            )}

            <button className="btn btn-primary" type="submit" style={{ width:'100%', justifyContent:'center', padding:13, marginTop:4 }} disabled={loading}>
              {loading ? <div className="spinner" style={{ width:16, height:16 }}/> : <ArrowRight size={16} />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Demo credentials */}
          <div style={{ marginTop:24, paddingTop:20, borderTop:'1px solid var(--border)' }}>
            <div style={{ fontSize:11, color:'var(--text3)', fontFamily:'var(--font-mono)', letterSpacing:'0.08em', marginBottom:10, textAlign:'center' }}>
              DEMO CREDENTIALS
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              <button className="btn btn-ghost" style={{ fontSize:12, justifyContent:'center' }} onClick={() => fillDemo(false)}>
                👤 Driver
              </button>
              <button className="btn btn-ghost" style={{ fontSize:12, justifyContent:'center' }} onClick={() => fillDemo(true)}>
                🔑 Admin
              </button>
            </div>
          </div>
        </div>

        <p style={{ textAlign:'center', marginTop:16, fontSize:12, color:'var(--text3)' }}>
          Portfolio project — no real payments processed
        </p>
      </div>
    </div>
  );
}
