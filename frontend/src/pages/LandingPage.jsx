import React, { useState } from 'react';
import { ShieldCheck, Zap, Award, Sparkles, ArrowRight, DollarSign, Clock, Activity } from 'lucide-react';

export default function LandingPage({ onStartBooking, onAuthClick, user }) {
  const [calcHours, setCalcHours] = useState(2);
  const [calcType, setCalcType] = useState('standard');

  const baseRates = {
    compact: 4.00,
    standard: 5.00,
    suv: 6.00,
    ev: 7.00
  };

  const calculatedCost = (baseRates[calcType] * calcHours).toFixed(2);

  return (
    <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '80px' }}>

      {/* ── 1. HERO SECTION ── */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        gap: '40px',
        alignItems: 'center',
        padding: '40px 0 20px',
        position: 'relative'
      }}>
        {/* Ambient glow */}
        <div style={{
          position: 'absolute', top: '20%', right: '5%',
          width: '350px', height: '350px',
          background: 'rgba(59, 130, 246, 0.08)',
          borderRadius: '50%', filter: 'blur(100px)', zIndex: -1
        }} />

        {/* LEFT: Hero text */}
        <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'var(--form-bg)',
            border: '1px solid var(--border-glass)',
            padding: '8px 16px', borderRadius: '20px',
            fontSize: '0.85rem', color: 'var(--text-secondary)',
            marginBottom: '24px'
          }}>
            <Sparkles size={14} color="var(--accent-secondary)" />
            <span>Futuristic Smart Parking Experience</span>
          </div>

          <h1 style={{
            fontFamily: 'var(--font-family-title)',
            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
            fontWeight: 800, lineHeight: 1.1,
            letterSpacing: '-0.03em', marginBottom: '24px',
            color: 'var(--text-primary)'
          }}>
            Park Smarter.<br />
            <span style={{
              color: 'var(--accent-primary)',
              filter: 'drop-shadow(0 0 10px rgba(59, 130, 246, 0.2))'
            }}>
              Reserve Spot Instantly.
            </span>
          </h1>

          <p style={{
            color: 'var(--text-secondary)', fontSize: '1.1rem',
            lineHeight: 1.6, marginBottom: '40px', maxWidth: '550px'
          }}>
            Ditch the endless search. Smart Parking System allows you to reserve smart parking slots from home,
            check real-time garage occupancy, complete premium checkouts, and earn loyalty reward credits.
          </p>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <button
              onClick={onStartBooking}
              className="btn btn-primary"
              style={{ padding: '14px 32px', fontSize: '1.05rem' }}
            >
              Book Parking Slot Now <ArrowRight size={18} />
            </button>
            {!user && (
              <button
                onClick={onAuthClick}
                className="btn btn-secondary"
                style={{ padding: '14px 32px', fontSize: '1.05rem' }}
              >
                Join Driver Club
              </button>
            )}
          </div>
        </div>

        {/* RIGHT: Animated Parking HUD (no image – pure CSS/SVG) */}
        <div className="glass-panel animate-slide" style={{
          position: 'relative', padding: '24px',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-glass-glow)',
          overflow: 'hidden',
          minHeight: '340px',
          display: 'flex', flexDirection: 'column', gap: '16px'
        }}>
          {/* HUD Header */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-secondary)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: 'var(--state-available)',
                animation: 'pulseGlow 2s infinite'
              }} />
              <span>TERMINAL HUD : ACTIVE</span>
            </div>
            <span>SYS_VER_24.15</span>
          </div>

          {/* Slot Grid Visual */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '10px', flex: 1
          }}>
            {[
              { id: 'A1', status: 'available', type: 'STD' },
              { id: 'A2', status: 'occupied', type: 'STD' },
              { id: 'A3', status: 'available', type: 'EV' },
              { id: 'A4', status: 'reserved', type: 'SUV' },
              { id: 'B1', status: 'available', type: 'CPT' },
              { id: 'B2', status: 'available', type: 'STD' },
              { id: 'B3', status: 'maintenance', type: 'STD' },
              { id: 'B4', status: 'available', type: 'EV' },
            ].map(slot => {
              const colorMap = {
                available: 'var(--state-available)',
                occupied: 'var(--state-occupied)',
                reserved: 'var(--state-reserved)',
                maintenance: 'var(--state-maintenance)'
              };
              const bgMap = {
                available: 'rgba(16,185,129,0.12)',
                occupied: 'rgba(239,68,68,0.12)',
                reserved: 'rgba(245,158,11,0.12)',
                maintenance: 'rgba(107,114,128,0.12)'
              };
              return (
                <div key={slot.id} style={{
                  background: bgMap[slot.status],
                  border: `1px solid ${colorMap[slot.status]}`,
                  borderRadius: '10px',
                  padding: '10px 6px',
                  textAlign: 'center',
                  transition: 'var(--transition-smooth)'
                }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: colorMap[slot.status] }}>{slot.id}</div>
                  <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: '2px' }}>{slot.type}</div>
                  <div style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: colorMap[slot.status],
                    margin: '6px auto 0',
                    boxShadow: `0 0 6px ${colorMap[slot.status]}`,
                    animation: slot.status === 'available' ? 'pulseGlow 2s infinite' : 'none'
                  }} />
                </div>
              );
            })}
          </div>

          {/* Stats Row */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '10px', borderTop: '1px solid var(--border-glass)',
            paddingTop: '14px'
          }}>
            {[
              { label: 'Available', value: '5', color: 'var(--state-available)' },
              { label: 'Occupied', value: '2', color: 'var(--state-occupied)' },
              { label: 'EV Active', value: '2', color: 'var(--state-ev)' },
            ].map(stat => (
              <div key={stat.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: stat.color, fontFamily: 'var(--font-family-title)' }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* EV label tag */}
          <div className="glass-panel" style={{
            position: 'absolute', bottom: '20px', right: '20px',
            padding: '8px 14px', borderRadius: '20px',
            display: 'flex', alignItems: 'center', gap: '6px',
            border: '1px solid var(--state-ev)',
            background: 'rgba(6,182,212,0.1)'
          }}>
            <Zap size={13} color="var(--state-ev)" />
            <span style={{ fontSize: '0.72rem', fontWeight: 'bold', color: 'var(--state-ev)' }}>
              Floor 1 Fast Chargers Active
            </span>
          </div>
        </div>
      </section>

      {/* ── 2. LIVE RATE ESTIMATOR ── */}
      <section style={{ maxWidth: '900px', width: '100%', margin: '0 auto' }}>
        <div className="glass-panel" style={{
          padding: '40px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '40px',
          border: '1px solid var(--border-glass-glow)'
        }}>
          {/* Rate Selection */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'left' }}>
            <h3 style={{ fontSize: '1.5rem', fontFamily: 'var(--font-family-title)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
              <Clock size={20} color="var(--accent-primary)" /> Instant Rate Calculator
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              Adjust the slider and select space properties to estimate your booking total.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label className="form-label" style={{ margin: 0 }}>Duration (Hours)</label>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{calcHours} Hours</span>
                </div>
                <input
                  type="range" min="1" max="24" value={calcHours}
                  onChange={e => setCalcHours(parseInt(e.target.value))}
                  style={{
                    width: '100%', accentColor: 'var(--accent-primary)',
                    background: 'var(--form-bg)', height: '6px',
                    borderRadius: '3px', cursor: 'pointer'
                  }}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Select Space Properties</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {Object.keys(baseRates).map(type => (
                    <button
                      key={type}
                      onClick={() => setCalcType(type)}
                      style={{
                        padding: '10px 14px',
                        background: calcType === type ? 'rgba(59, 130, 246, 0.12)' : 'var(--form-bg)',
                        border: calcType === type ? '1px solid var(--accent-primary)' : '1px solid var(--border-glass)',
                        borderRadius: 'var(--radius-sm)',
                        color: calcType === type ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        textTransform: 'capitalize',
                        fontSize: '0.85rem', fontWeight: 600,
                        transition: 'var(--transition-smooth)'
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Output panel */}
          <div style={{
            background: 'var(--form-bg)',
            border: '1px dashed var(--border-glass)',
            borderRadius: 'var(--radius-md)',
            padding: '30px',
            display: 'flex', flexDirection: 'column',
            justifyContent: 'space-between', alignItems: 'center', textAlign: 'center'
          }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Estimated Cost
              </span>
              <div style={{
                fontSize: '3.5rem', fontFamily: 'var(--font-family-title)',
                fontWeight: 800, color: 'var(--text-primary)',
                margin: '10px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'center'
              }}>
                <span style={{ fontSize: '1.5rem', marginTop: '8px', color: 'var(--accent-primary)' }}>$</span>
                {calculatedCost}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Base rate of ${baseRates[calcType].toFixed(2)}/hour applied. Actual pricing may reflect dynamic peak demand surge additions.
              </p>
            </div>
            <button
              onClick={onStartBooking}
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', marginTop: '24px' }}
            >
              Choose Slot on Map
            </button>
          </div>
        </div>
      </section>

      {/* ── 3. PLATFORM FEATURES ── */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
        <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-family-title)', textAlign: 'center', color: 'var(--text-primary)' }}>
          Platform Built For Drivers
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {[
            {
              icon: <Zap size={24} />,
              color: 'var(--state-ev)', bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.2)',
              title: 'EV Charging Slots',
              desc: 'Dedicated spaces equipped with high-voltage fast chargers. Lock in charging slots in advance and arrive to plug-in.'
            },
            {
              icon: <ShieldCheck size={24} />,
              color: 'var(--state-available)', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)',
              title: 'Anti-Overlapping Lock',
              desc: 'Automated database lock layers inspect overlaps down to the minute, guaranteeing your spot is ready and waiting.'
            },
            {
              icon: <Award size={24} />,
              color: 'var(--state-reserved)', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)',
              title: 'Loyalty Driver Rewards',
              desc: 'Accumulate points on every transaction (1 point per $1 spent). Redeem loyalty stats for premium covered spaces or VIP slot options.'
            }
          ].map(card => (
            <div key={card.title} className="glass-panel" style={{ padding: '30px', textAlign: 'left' }}>
              <div style={{
                background: card.bg, border: `1px solid ${card.border}`,
                padding: '12px', borderRadius: '12px',
                width: 'max-content', color: card.color, marginBottom: '20px'
              }}>
                {card.icon}
              </div>
              <h4 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>{card.title}</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
