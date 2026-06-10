// src/components/ParkingLot.jsx
import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { Zap, Star, Wrench, Info } from 'lucide-react';

const STATUS_COLOR = {
  available:   '#10b981',
  occupied:    '#f43f5e',
  reserved:    '#f59e0b',
  maintenance: '#64748b',
};

const TYPE_LABEL = {
  standard: 'Standard',
  premium:  'Premium',
  ev:       'EV Charging',
  disabled: 'Accessible',
};

export default function ParkingLot({ onSelectSlot }) {
  const [slots, setSlots]     = useState([]);
  const [floor, setFloor]     = useState(1);
  const [hoveredId, setHov]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.slots(floor)
      .then(setSlots)
      .catch(console.error)
      .finally(() => setLoading(false));

    const interval = setInterval(() => {
      api.slots(floor).then(setSlots).catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [floor]);

  // Stats
  const stats = {
    available:   slots.filter(s => s.status === 'available').length,
    occupied:    slots.filter(s => s.status === 'occupied').length,
    reserved:    slots.filter(s => s.status === 'reserved').length,
    maintenance: slots.filter(s => s.status === 'maintenance').length,
  };

  const COLS = 5;
  const ROWS = Math.ceil(slots.length / COLS);
  const CELL_W = 96, CELL_H = 80, GAP_X = 16, GAP_Y = 14, PAD = 20;
  const SVG_W = COLS * CELL_W + (COLS - 1) * GAP_X + PAD * 2;
  const SVG_H = ROWS * CELL_H + (ROWS - 1) * GAP_Y + PAD * 2;

  return (
    <div>
      {/* Floor tabs + legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[1, 2].map(f => (
            <button
              key={f}
              className="btn"
              onClick={() => setFloor(f)}
              style={{
                background: floor === f ? 'linear-gradient(135deg, var(--cyan), var(--cyan2))' : 'var(--surface)',
                color: floor === f ? '#080c14' : 'var(--text2)',
                border: '1px solid ' + (floor === f ? 'transparent' : 'var(--border)'),
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            >
              Floor {f}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {Object.entries(STATUS_COLOR).map(([status, color]) => (
            <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
              <span style={{ fontSize: 12, color: 'var(--text2)', textTransform: 'capitalize', fontFamily: 'var(--font-mono)' }}>
                {status} ({stats[status] || 0})
              </span>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            width={SVG_W}
            height={SVG_H}
            style={{ display: 'block', maxWidth: '100%' }}
          >
            {/* Aisle markings */}
            <defs>
              <pattern id="aisle" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="12" y2="12" stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
              </pattern>
              <filter id="glow-cyan">
                <feGaussianBlur stdDeviation="3" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <filter id="glow-amber">
                <feGaussianBlur stdDeviation="2" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Background */}
            <rect width={SVG_W} height={SVG_H} fill="url(#aisle)" rx="12" />

            {slots.map((slot, i) => {
              const col = i % COLS;
              const row = Math.floor(i / COLS);
              const x   = PAD + col * (CELL_W + GAP_X);
              const y   = PAD + row * (CELL_H + GAP_Y);
              const color = STATUS_COLOR[slot.status] || '#64748b';
              const isEV  = slot.type === 'ev';
              const isPrem = slot.type === 'premium';
              const isAvail = slot.status === 'available';
              const isHov  = hoveredId === slot.id;
              const isMaint = slot.status === 'maintenance';

              return (
                <g
                  key={slot.id}
                  transform={`translate(${x},${y})`}
                  onClick={() => isAvail && onSelectSlot(slot)}
                  onMouseEnter={() => setHov(slot.id)}
                  onMouseLeave={() => setHov(null)}
                  style={{ cursor: isAvail ? 'pointer' : 'default' }}
                >
                  {/* Slot box */}
                  <rect
                    width={CELL_W}
                    height={CELL_H}
                    rx={8}
                    fill={`${color}18`}
                    stroke={isHov && isAvail ? color : `${color}55`}
                    strokeWidth={isHov && isAvail ? 2 : 1}
                    filter={isEV && isAvail ? 'url(#glow-cyan)' : isPrem ? 'url(#glow-amber)' : undefined}
                  />

                  {/* Hover highlight */}
                  {isHov && isAvail && (
                    <rect
                      width={CELL_W}
                      height={CELL_H}
                      rx={8}
                      fill={`${color}22`}
                    />
                  )}

                  {/* Lane lines at bottom */}
                  <line x1={8} y1={CELL_H - 2} x2={CELL_W - 8} y2={CELL_H - 2}
                    stroke={`${color}44`} strokeWidth={2} strokeDasharray="4 4" />

                  {/* Status dot */}
                  <circle cx={CELL_W - 10} cy={10} r={4} fill={color}
                    opacity={isEV ? 1 : 0.85} />
                  {isEV && isAvail && (
                    <circle cx={CELL_W - 10} cy={10} r={7} fill="none"
                      stroke={color} strokeWidth={1} opacity={0.4}>
                      <animate attributeName="r" values="4;8;4" dur="2s" repeatCount="indefinite"/>
                      <animate attributeName="opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite"/>
                    </circle>
                  )}

                  {/* Slot name */}
                  <text x={CELL_W / 2} y={30}
                    textAnchor="middle" dominantBaseline="middle"
                    fill={color} fontSize={18} fontWeight={700}
                    fontFamily="'Space Mono', monospace" letterSpacing="1">
                    {slot.name}
                  </text>

                  {/* Type icon area */}
                  <text x={CELL_W / 2} y={52}
                    textAnchor="middle" dominantBaseline="middle"
                    fill={`${color}99`} fontSize={9}
                    fontFamily="'Space Mono', monospace" letterSpacing="0.5">
                    {isEV ? '⚡ EV' : isPrem ? '★ PREM' : isMaint ? '⚙ MAINT' : slot.type.toUpperCase()}
                  </text>

                  {/* Price multiplier */}
                  {slot.price_multiplier > 1 && (
                    <text x={10} y={10}
                      dominantBaseline="middle"
                      fill={`${color}99`} fontSize={8}
                      fontFamily="'Space Mono', monospace">
                      {slot.price_multiplier}x
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Floor capacity bar */}
      <div style={{ marginTop: 20, padding: '14px 16px', background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--text2)', fontFamily: 'var(--font-mono)' }}>FLOOR {floor} CAPACITY</span>
          <span style={{ fontSize: 12, color: 'var(--text)', fontFamily: 'var(--font-mono)' }}>
            {stats.available} / {slots.length} available
          </span>
        </div>
        <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${slots.length ? ((slots.length - stats.available) / slots.length) * 100 : 0}%`,
            background: 'linear-gradient(90deg, var(--emerald), var(--cyan))',
            borderRadius: 3,
            transition: 'width 0.5s ease',
          }} />
        </div>
      </div>
    </div>
  );
}
