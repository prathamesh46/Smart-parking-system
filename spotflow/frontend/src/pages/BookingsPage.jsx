// src/pages/BookingsPage.jsx
import { useState, useEffect } from 'react';
import { CalendarCheck, Clock, DollarSign, XCircle, Ticket, RefreshCw, MapPin } from 'lucide-react';
import { api } from '../utils/api';
import BookingTicket from '../components/BookingTicket';

function useCountdown(endTime) {
  const [remaining, setRemaining] = useState('');
  useEffect(() => {
    function update() {
      const diff = new Date(endTime) - Date.now();
      if (diff <= 0) { setRemaining('Expired'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${h}h ${m}m ${s}s`);
    }
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [endTime]);
  return remaining;
}

function BookingCard({ booking, onCancel, onViewTicket }) {
  const countdown = useCountdown(booking.end_time);
  const isActive  = booking.status === 'active';
  const startDate = new Date(booking.start_time);
  const endDate   = new Date(booking.end_time);

  function fmt(d) {
    return new Date(d).toLocaleString('en-US', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
  }

  return (
    <div className="glass" style={{
      padding:20,
      borderLeft: `3px solid ${
        isActive ? 'var(--emerald)' :
        booking.status === 'cancelled' ? 'var(--rose)' : 'var(--slate)'
      }`,
      animation:'fadeIn 0.3s ease forwards',
    }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
        <div style={{ display:'flex', gap:14, alignItems:'center' }}>
          <div style={{
            width:48, height:48, borderRadius:12,
            background: isActive ? 'rgba(16,185,129,0.1)' : 'var(--surface)',
            border:`1px solid ${isActive ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
            display:'flex', alignItems:'center', justifyContent:'center',
            fontFamily:'var(--font-mono)', fontWeight:700, fontSize:16, color:'var(--text)',
          }}>
            {booking.slot_name}
          </div>
          <div>
            <div style={{ fontWeight:600, fontSize:15, color:'var(--text)', marginBottom:3 }}>
              Floor {booking.floor} · {(booking.slot_type||'standard').charAt(0).toUpperCase() + (booking.slot_type||'standard').slice(1)} Slot
            </div>
            <span className={`badge badge-${booking.status}`}>
              {booking.status}
            </span>
          </div>
        </div>

        <div style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--cyan)' }}>
          ${parseFloat(booking.total_amount).toFixed(2)}
        </div>
      </div>

      <div style={{ marginTop:14, display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
        <div style={{ padding:'10px 12px', background:'var(--surface)', borderRadius:8, border:'1px solid var(--border)' }}>
          <div style={{ fontSize:10, color:'var(--text3)', fontFamily:'var(--font-mono)', marginBottom:3 }}>CHECK-IN</div>
          <div style={{ fontSize:13, color:'var(--text)' }}>{fmt(booking.start_time)}</div>
        </div>
        <div style={{ padding:'10px 12px', background:'var(--surface)', borderRadius:8, border:'1px solid var(--border)' }}>
          <div style={{ fontSize:10, color:'var(--text3)', fontFamily:'var(--font-mono)', marginBottom:3 }}>CHECK-OUT</div>
          <div style={{ fontSize:13, color:'var(--text)' }}>{fmt(booking.end_time)}</div>
        </div>
      </div>

      {isActive && (
        <div style={{
          marginTop:12, padding:'10px 14px',
          background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.2)',
          borderRadius:8, display:'flex', alignItems:'center', gap:8,
          fontSize:13, color:'var(--emerald)',
        }}>
          <Clock size={14} />
          <span style={{ fontFamily:'var(--font-mono)' }}>Time remaining: {countdown}</span>
        </div>
      )}

      <div style={{ marginTop:14, display:'flex', gap:8 }}>
        <button className="btn btn-ghost" style={{ fontSize:12 }} onClick={() => onViewTicket(booking)}>
          <Ticket size={14} /> View Ticket
        </button>
        {isActive && (
          <button className="btn btn-danger" style={{ fontSize:12 }} onClick={() => onCancel(booking.id)}>
            <XCircle size={14} /> Cancel
          </button>
        )}
      </div>
    </div>
  );
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [ticket,   setTicket]   = useState(null);
  const [cancelling, setCancelling] = useState(null);

  async function load() {
    setLoading(true);
    try { setBookings(await api.myBookings()); }
    catch(e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleCancel(id) {
    if (!confirm('Cancel this booking?')) return;
    setCancelling(id);
    try {
      await api.cancelBooking(id);
      await load();
    } catch(e) { alert(e.message); }
    finally { setCancelling(null); }
  }

  const active    = bookings.filter(b => b.status === 'active');
  const past      = bookings.filter(b => b.status !== 'active');

  return (
    <div style={{ padding:'28px 32px', height:'100%', overflowY:'auto' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
            <CalendarCheck size={20} color="var(--cyan)" />
            <h1 style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--text)' }}>
              My Bookings
            </h1>
          </div>
          <p style={{ color:'var(--text2)', fontSize:14 }}>{bookings.length} total bookings</p>
        </div>
        <button className="btn btn-ghost" onClick={load} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:'60px 0' }}>
          <div className="spinner" style={{ width:32, height:32 }} />
        </div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign:'center', padding:'80px 0', color:'var(--text2)' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🅿️</div>
          <div style={{ fontSize:16, fontWeight:600, color:'var(--text)', marginBottom:6 }}>No bookings yet</div>
          <div style={{ fontSize:14 }}>Head to Parking Lots to reserve your first spot</div>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
          {active.length > 0 && (
            <section>
              <div style={{ fontSize:12, color:'var(--cyan)', fontFamily:'var(--font-mono)', letterSpacing:'0.1em', marginBottom:14 }}>
                ACTIVE ({active.length})
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {active.map(b => (
                  <BookingCard key={b.id} booking={b}
                    onCancel={handleCancel}
                    onViewTicket={setTicket} />
                ))}
              </div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <div style={{ fontSize:12, color:'var(--text3)', fontFamily:'var(--font-mono)', letterSpacing:'0.1em', marginBottom:14 }}>
                HISTORY ({past.length})
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {past.map(b => (
                  <BookingCard key={b.id} booking={b}
                    onCancel={handleCancel}
                    onViewTicket={setTicket} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {ticket && (
        <BookingTicket booking={ticket} onClose={() => setTicket(null)} />
      )}
    </div>
  );
}
