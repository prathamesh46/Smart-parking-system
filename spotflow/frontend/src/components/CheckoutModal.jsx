// src/components/CheckoutModal.jsx
import { useState, useEffect } from 'react';
import { X, Lock, CreditCard } from 'lucide-react';
import { api } from '../utils/api';
import confetti from 'canvas-confetti';

export default function CheckoutModal({ slot, startTime, endTime, price, onSuccess, onClose }) {
  const [name,   setName]   = useState('');
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv,    setCvv]    = useState('');
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  function formatCard(v) {
    const d = v.replace(/\D/g, '').slice(0, 16);
    return d.replace(/(.{4})/g, '$1 ').trim();
  }
  function formatExpiry(v) {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0,2)}/${d.slice(2)}` : d;
  }
  const displayNum = number || '•••• •••• •••• ••••';
  const displayExp = expiry || 'MM/YY';
  const displayName = name || 'YOUR NAME';

  async function submit() {
    if (!name || !number || !expiry || !cvv) { setError('All fields required'); return; }
    if (number.replace(/\s/g,'').length < 16) { setError('Invalid card number'); return; }
    setLoading(true); setError('');
    try {
      const booking = await api.createBooking({
        slot_id: slot.id,
        start_time: startTime,
        end_time: endTime,
        card_last4: number.replace(/\s/g,'').slice(-4),
      });
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ['#00d4ff','#10b981','#f59e0b'] });
      onSuccess(booking);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(8,12,20,0.85)',
      backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px',
    }}
    onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-strong animate-fade" style={{ width: '100%', maxWidth: 480, padding: 32 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 17, color: 'var(--text)' }}>
              Secure Checkout
            </div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>
              Slot {slot.name} · Floor {slot.floor}
            </div>
          </div>
          <button className="btn btn-ghost" style={{ padding: '8px' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* 3D Card */}
        <div style={{ perspective: 1000, marginBottom: 28 }}>
          <div style={{
            position: 'relative',
            width: '100%', height: 190,
            transformStyle: 'preserve-3d',
            transition: 'transform 0.6s cubic-bezier(0.4,0,0.2,1)',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}>
            {/* Front */}
            <div style={{
              position: 'absolute', inset: 0,
              backfaceVisibility: 'hidden',
              borderRadius: 16,
              padding: '24px 28px',
              background: 'linear-gradient(135deg, #0d1f35 0%, #1a3050 40%, #0d2640 100%)',
              border: '1px solid rgba(0,212,255,0.2)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
              overflow: 'hidden',
            }}>
              {/* Decorative circles */}
              <div style={{ position:'absolute', right:-30, top:-30, width:120, height:120, borderRadius:'50%', background:'rgba(0,212,255,0.05)' }}/>
              <div style={{ position:'absolute', right:20, top:20, width:60, height:60, borderRadius:'50%', background:'rgba(0,212,255,0.05)' }}/>

              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:28 }}>
                <div style={{ fontFamily:'var(--font-mono)', fontSize:16, fontWeight:700, color:'var(--cyan)', letterSpacing:'0.15em' }}>SPOTFLOW</div>
                <div style={{ width:42, height:28, borderRadius:4, background:'linear-gradient(135deg, #ffd700, #ffa500)', opacity:0.9 }}/>
              </div>

              {/* Chip */}
              <div style={{ width:42, height:32, borderRadius:6, background:'linear-gradient(135deg, #c8a850, #a07820)', marginBottom:16, border:'1px solid rgba(255,200,50,0.4)' }}/>

              <div style={{ fontFamily:'var(--font-mono)', fontSize:18, color:'var(--text)', letterSpacing:'0.12em', marginBottom:16 }}>
                {displayNum}
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end' }}>
                <div>
                  <div style={{ fontSize:9, color:'var(--text2)', fontFamily:'var(--font-mono)', letterSpacing:'0.1em', marginBottom:2 }}>CARD HOLDER</div>
                  <div style={{ fontSize:13, color:'var(--text)', fontFamily:'var(--font-mono)', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                    {displayName}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:9, color:'var(--text2)', fontFamily:'var(--font-mono)', letterSpacing:'0.1em', marginBottom:2 }}>EXPIRES</div>
                  <div style={{ fontSize:13, color:'var(--text)', fontFamily:'var(--font-mono)' }}>{displayExp}</div>
                </div>
              </div>
            </div>

            {/* Back */}
            <div style={{
              position: 'absolute', inset: 0,
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderRadius: 16,
              background: 'linear-gradient(135deg, #0d1f35 0%, #1a3050 100%)',
              border: '1px solid rgba(0,212,255,0.2)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              overflow: 'hidden',
            }}>
              <div style={{ height:44, background:'rgba(0,0,0,0.5)', marginTop:28 }}/>
              <div style={{ padding:'16px 24px' }}>
                <div style={{ fontSize:9, color:'var(--text2)', fontFamily:'var(--font-mono)', marginBottom:6, letterSpacing:'0.1em' }}>CVV</div>
                <div style={{
                  background:'rgba(255,255,255,0.9)', color:'#0a0a0a',
                  padding:'8px 16px', borderRadius:6,
                  fontFamily:'var(--font-mono)', fontSize:15, textAlign:'right', letterSpacing:'0.3em',
                }}>
                  {cvv || '•••'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <input
            className="input"
            placeholder="Cardholder Name"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          <input
            className="input"
            placeholder="Card Number"
            value={number}
            onChange={e => setNumber(formatCard(e.target.value))}
            maxLength={19}
          />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <input
              className="input"
              placeholder="MM/YY"
              value={expiry}
              onChange={e => setExpiry(formatExpiry(e.target.value))}
              maxLength={5}
            />
            <input
              className="input"
              placeholder="CVV"
              type="password"
              value={cvv}
              onChange={e => setCvv(e.target.value.replace(/\D/g,'').slice(0,4))}
              onFocus={() => setFlipped(true)}
              onBlur={() => setFlipped(false)}
              maxLength={4}
            />
          </div>

          {error && (
            <div style={{ color:'var(--rose)', fontSize:13, padding:'8px 12px', background:'rgba(244,63,94,0.1)', borderRadius:8, border:'1px solid rgba(244,63,94,0.2)' }}>
              {error}
            </div>
          )}

          {/* Total */}
          <div style={{ padding:'14px 16px', background:'var(--surface)', borderRadius:12, border:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ color:'var(--text2)', fontSize:14 }}>Total Amount</span>
            <span style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--cyan)' }}>
              ${price}
            </span>
          </div>

          <button
            className="btn btn-primary"
            style={{ width:'100%', justifyContent:'center', padding:'14px', fontSize:15 }}
            onClick={submit}
            disabled={loading}
          >
            {loading ? <div className="spinner" style={{ width:18, height:18 }} /> : <Lock size={16} />}
            {loading ? 'Processing...' : 'Pay & Reserve Slot'}
          </button>

          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, color:'var(--text3)', fontSize:11 }}>
            <Lock size={11} />
            <span style={{ fontFamily:'var(--font-mono)' }}>256-bit SSL encrypted · Mock payment demo</span>
          </div>
        </div>
      </div>
    </div>
  );
}
