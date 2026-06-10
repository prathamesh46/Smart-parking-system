// src/pages/AdminPage.jsx
import { useState, useEffect } from 'react';
import { ShieldCheck, Users, TrendingUp, Activity, RefreshCw, Wrench, CheckCircle } from 'lucide-react';
import { api } from '../utils/api';

// ── Inline SVG Revenue Chart ─────────────────────────────────────────────────
function RevenueChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ height:160, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text3)', fontSize:13 }}>
        No revenue data yet
      </div>
    );
  }
  const W = 500, H = 150, PAD = { t:10, r:10, b:30, l:44 };
  const vals = data.map(d => parseFloat(d.revenue) || 0);
  const maxV = Math.max(...vals, 1);
  const gW   = W - PAD.l - PAD.r;
  const gH   = H - PAD.t - PAD.b;
  const step  = gW / Math.max(vals.length - 1, 1);

  const points = vals.map((v, i) => `${PAD.l + i * step},${PAD.t + gH - (v / maxV) * gH}`).join(' ');
  const area   = `${PAD.l},${PAD.t + gH} ${points} ${PAD.l + (vals.length-1)*step},${PAD.t + gH}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(0,212,255,0.25)"/>
          <stop offset="100%" stopColor="rgba(0,212,255,0)"/>
        </linearGradient>
      </defs>
      {/* Y axis lines */}
      {[0,.25,.5,.75,1].map(f => (
        <g key={f}>
          <line x1={PAD.l} x2={W-PAD.r} y1={PAD.t + gH*(1-f)} y2={PAD.t + gH*(1-f)}
            stroke="rgba(255,255,255,0.05)" strokeWidth={1}/>
          <text x={PAD.l-6} y={PAD.t + gH*(1-f) + 4} textAnchor="end"
            fill="rgba(255,255,255,0.3)" fontSize={9} fontFamily="'Space Mono',monospace">
            ${Math.round(maxV * f)}
          </text>
        </g>
      ))}
      {/* Area */}
      <polygon points={area} fill="url(#revGrad)" />
      {/* Line */}
      <polyline points={points} fill="none" stroke="#00d4ff" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"/>
      {/* Dots + labels */}
      {vals.map((v, i) => (
        <g key={i}>
          <circle cx={PAD.l + i*step} cy={PAD.t + gH - (v/maxV)*gH} r={3} fill="#00d4ff"/>
          <text x={PAD.l + i*step} y={H-8} textAnchor="middle"
            fill="rgba(255,255,255,0.3)" fontSize={8} fontFamily="'Space Mono',monospace">
            {data[i].day?.slice(5) || ''}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── Occupancy Chart ──────────────────────────────────────────────────────────
function OccupancyChart({ data }) {
  if (!data || data.length === 0) return null;
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
      {data.map(d => {
        const pct = d.total > 0 ? Math.round((d.taken / d.total) * 100) : 0;
        const color = pct > 80 ? 'var(--rose)' : pct > 60 ? 'var(--amber)' : 'var(--emerald)';
        return (
          <div key={d.floor}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
              <span style={{ fontSize:13, color:'var(--text2)', fontFamily:'var(--font-mono)' }}>FLOOR {d.floor}</span>
              <span style={{ fontSize:13, color, fontFamily:'var(--font-mono)', fontWeight:600 }}>{pct}% occupied</span>
            </div>
            <div style={{ height:10, background:'var(--border)', borderRadius:5, overflow:'hidden' }}>
              <div style={{
                height:'100%', width:`${pct}%`,
                background: color,
                borderRadius:5,
                transition:'width 0.6s ease',
              }}/>
            </div>
            <div style={{ fontSize:11, color:'var(--text3)', marginTop:4, fontFamily:'var(--font-mono)' }}>
              {d.taken} / {d.total} slots
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Stat widget ──────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="glass" style={{ padding:'18px 20px' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
        <span style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', letterSpacing:'0.05em' }}>{label}</span>
        <div style={{ width:32, height:32, borderRadius:8, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Icon size={16} color={color} />
        </div>
      </div>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:26, fontWeight:700, color:'var(--text)' }}>{value}</div>
      {sub && <div style={{ fontSize:12, color:'var(--text3)', marginTop:4 }}>{sub}</div>}
    </div>
  );
}

export default function AdminPage() {
  const [stats,   setStats]   = useState(null);
  const [slots,   setSlots]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [tab,     setTab]     = useState('overview');

  async function load() {
    setLoading(true);
    try {
      const [s, sl] = await Promise.all([api.adminStats(), api.adminSlots()]);
      setStats(s); setSlots(sl);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function toggleMaintenance(slot) {
    const newStatus = slot.status === 'maintenance' ? 'available' : 'maintenance';
    setUpdating(slot.id);
    try {
      const updated = await api.updateSlotStatus(slot.id, newStatus);
      setSlots(prev => prev.map(s => s.id === slot.id ? updated : s));
    } catch(e) { alert(e.message); }
    finally { setUpdating(null); }
  }

  const slotStatusCount = stats?.slotStatus?.reduce((acc, s) => ({ ...acc, [s.status]: s.c }), {}) || {};

  return (
    <div style={{ padding:'28px 32px', height:'100%', overflowY:'auto' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
            <ShieldCheck size={20} color="var(--cyan)" />
            <h1 style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--text)' }}>
              Admin Console
            </h1>
          </div>
          <p style={{ color:'var(--text2)', fontSize:14 }}>Global metrics, analytics and slot controls</p>
        </div>
        <button className="btn btn-ghost" onClick={load} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:24 }}>
        {['overview','slots'].map(t => (
          <button key={t} className={`btn ${tab===t?'btn-primary':'btn-ghost'}`} style={{ fontSize:13 }} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:'60px 0' }}>
          <div className="spinner" style={{ width:32, height:32 }} />
        </div>
      ) : tab === 'overview' ? (
        <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
          {/* Stats grid */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(190px, 1fr))', gap:16 }}>
            <StatCard icon={Activity}   label="TOTAL BOOKINGS"  value={stats?.totalBookings || 0}  color="var(--cyan)"    />
            <StatCard icon={TrendingUp} label="TOTAL REVENUE"   value={`$${parseFloat(stats?.totalRevenue||0).toFixed(0)}`} color="var(--emerald)" />
            <StatCard icon={CheckCircle} label="ACTIVE NOW"     value={stats?.activeBookings || 0}  color="var(--amber)"   />
            <StatCard icon={Users}      label="REGISTERED USERS" value={stats?.totalUsers || 0}    color="var(--purple)"  />
          </div>

          {/* Slot status breakdown */}
          <div className="glass" style={{ padding:20 }}>
            <div style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:16, letterSpacing:'0.05em' }}>
              SLOT STATUS BREAKDOWN
            </div>
            <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
              {[
                { label:'Available',   key:'available',   color:'var(--emerald)' },
                { label:'Occupied',    key:'occupied',    color:'var(--rose)' },
                { label:'Reserved',    key:'reserved',    color:'var(--amber)' },
                { label:'Maintenance', key:'maintenance', color:'var(--slate)' },
              ].map(({ label, key, color }) => (
                <div key={key} style={{ flex:1, minWidth:100, padding:'12px 16px', background:'var(--surface)', borderRadius:10, border:`1px solid ${color}33`, textAlign:'center' }}>
                  <div style={{ fontFamily:'var(--font-mono)', fontSize:22, fontWeight:700, color }}>{slotStatusCount[key] || 0}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Charts row */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <div className="glass" style={{ padding:20 }}>
              <div style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:16, letterSpacing:'0.05em' }}>
                REVENUE TREND (7 DAYS)
              </div>
              <RevenueChart data={stats?.revenueByDay} />
            </div>
            <div className="glass" style={{ padding:20 }}>
              <div style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:16, letterSpacing:'0.05em' }}>
                OCCUPANCY BY FLOOR
              </div>
              <OccupancyChart data={stats?.occupancy} />
            </div>
          </div>
        </div>
      ) : (
        // Slots management tab
        <div>
          <div style={{ fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:16, letterSpacing:'0.05em' }}>
            ALL SLOTS — Click to toggle maintenance mode
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:10 }}>
            {slots.map(slot => {
              const STATUS_COLOR = { available:'var(--emerald)', occupied:'var(--rose)', reserved:'var(--amber)', maintenance:'var(--slate)' };
              const color = STATUS_COLOR[slot.status] || 'var(--text3)';
              const isMaint = slot.status === 'maintenance';
              const isUpdating = updating === slot.id;

              return (
                <button
                  key={slot.id}
                  onClick={() => !['occupied','reserved'].includes(slot.status) && toggleMaintenance(slot)}
                  disabled={isUpdating || ['occupied','reserved'].includes(slot.status)}
                  style={{
                    background:'var(--surface)',
                    border:`1px solid ${color}44`,
                    borderRadius:10,
                    padding:'12px 14px',
                    cursor: ['occupied','reserved'].includes(slot.status) ? 'not-allowed' : 'pointer',
                    textAlign:'left',
                    transition:'all 0.2s',
                    opacity: isUpdating ? 0.5 : 1,
                  }}
                >
                  <div style={{ fontFamily:'var(--font-mono)', fontSize:18, fontWeight:700, color:'var(--text)', marginBottom:4 }}>{slot.name}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginBottom:6 }}>F{slot.floor} · {slot.type}</div>
                  <span className={`badge badge-${slot.status}`}>{slot.status}</span>
                  {isMaint && <div style={{ marginTop:6, fontSize:10, color:'var(--amber)' }}>⚙ Click to restore</div>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
