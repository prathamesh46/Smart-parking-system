// src/components/SlotModal.jsx
import { useState, useEffect } from 'react';
import { X, Clock, DollarSign, Zap, Star, Car } from 'lucide-react';
import { api } from '../utils/api';

const TYPE_INFO = {
  standard: { icon: '🚗', label: 'Standard',   color: '#8a96aa' },
  premium:  { icon: '⭐', label: 'Premium',    color: '#f59e0b' },
  ev:       { icon: '⚡', label: 'EV Charging', color: '#00d4ff' },
  disabled: { icon: '♿', label: 'Accessible', color: '#8b5cf6' },
};

function toLocal(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function SlotModal({ slot, onProceed, onClose }) {
  const now     = new Date();
  const inHour  = new Date(now.getTime() + 60 * 60 * 1000);

  const [start, setStart] = useState(toLocal(now));
  const [end,   setEnd]   = useState(toLocal(inHour));
  const [price, setPrice] = useState(null);
  const [loading, setLoading] = useState(false);

  const type = TYPE_INFO[slot.type] || TYPE_INFO.standard;

  useEffect(() => {
    if (!start || !end || new Date(end) <= new Date(start)) { setPrice(null); return; }
    setLoading(true);
    api.slotPrice(slot.id, new Date(start).toISOString(), new Date(end).toISOString())
      .then(r => setPrice(r.price))
      .catch(() => setPrice(null))
      .finally(() => setLoading(false));
  }, [start, end, slot.id]);

  const hours = start && end ? Math.max(0, (new Date(end) - new Date(start)) / 3600000).toFixed(1) : 0;
  const valid = start && end && new Date(end) > new Date(start) && price !== null;

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:900,
      background:'rgba(8,12,20,0.8)', backdropFilter:'blur(6px)',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:20,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-strong animate-fade" style={{ width:'100%', maxWidth:460, padding:28 }}>
        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:24 }}>
          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <div style={{
              width:52, height:52, borderRadius:14,
              background:`${type.color}18`,
              border:`1px solid ${type.color}44`,
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:24,
            }}>
              {type.icon}
            </div>
            <div>
              <div style={{ fontFamily:'var(--font-mono)', fontSize:22, fontWeight:700, color:'var(--text)' }}>
                Slot {slot.name}
              </div>
              <div style={{ fontSize:13, color:'var(--text2)' }}>
                {type.label} · Floor {slot.floor}
              </div>
            </div>
          </div>
          <button className="btn btn-ghost" style={{ padding:8 }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Multiplier badge */}
        {slot.price_multiplier > 1 && (
          <div style={{
            padding:'8px 12px', marginBottom:20,
            background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.25)',
            borderRadius:10, fontSize:13, color:'var(--amber)',
          }}>
            ⚡ {slot.price_multiplier}× rate multiplier applies to this slot type
          </div>
        )}

        {/* Date/time pickers */}
        <div style={{ display:'flex', flexDirection:'column', gap:14, marginBottom:20 }}>
          <div>
            <label style={{ display:'block', fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:6, letterSpacing:'0.05em' }}>
              CHECK-IN
            </label>
            <input
              className="input"
              type="datetime-local"
              value={start}
              min={toLocal(now)}
              onChange={e => setStart(e.target.value)}
              style={{ colorScheme:'dark' }}
            />
          </div>
          <div>
            <label style={{ display:'block', fontSize:12, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:6, letterSpacing:'0.05em' }}>
              CHECK-OUT
            </label>
            <input
              className="input"
              type="datetime-local"
              value={end}
              min={start}
              onChange={e => setEnd(e.target.value)}
              style={{ colorScheme:'dark' }}
            />
          </div>
        </div>

        {/* Price preview */}
        <div style={{ padding:'16px 20px', background:'var(--surface)', borderRadius:14, border:'1px solid var(--border)', marginBottom:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, color:'var(--text2)', fontSize:14 }}>
              <Clock size={15} />
              Duration
            </div>
            <span style={{ fontFamily:'var(--font-mono)', color:'var(--text)', fontSize:14 }}>
              {hours} hrs
            </span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, color:'var(--text2)', fontSize:14 }}>
              <DollarSign size={15} />
              Estimated Total
            </div>
            <div style={{ fontFamily:'var(--font-mono)', fontSize:22, fontWeight:700, color:'var(--cyan)' }}>
              {loading ? <div className="spinner" style={{ width:18, height:18 }}/> : price !== null ? `$${price}` : '—'}
            </div>
          </div>
          <div style={{ marginTop:8, fontSize:11, color:'var(--text3)', fontFamily:'var(--font-mono)' }}>
            * Includes dynamic pricing — surge, peak & type factors
          </div>
        </div>

        <button
          className="btn btn-primary"
          style={{ width:'100%', justifyContent:'center', padding:14, fontSize:15 }}
          disabled={!valid || loading}
          onClick={() => onProceed({ startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString(), price })}
        >
          Continue to Payment →
        </button>
      </div>
    </div>
  );
}
