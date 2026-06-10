import React from 'react';

/**
 * Modern SVG Line Graph displaying 7-day revenue trends.
 * Features grid guidelines, glowing gradient boundaries, and data labels.
 */
export function RevenueLineChart({ data }) {
  if (!data || data.length === 0) return <div style={{ color: 'var(--text-muted)' }}>No trend data.</div>;

  const width = 500;
  const height = 180;
  const padding = 30;

  const maxVal = Math.max(...data.map(d => d.revenue), 100) * 1.1; // 10% buffer
  
  // Map points to SVG coordinates
  const points = data.map((d, i) => {
    const x = padding + (i * (width - 2 * padding)) / (data.length - 1);
    const y = height - padding - (d.revenue * (height - 2 * padding)) / maxVal;
    return { x, y, label: d.date, value: d.revenue };
  });

  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  // Fill path for background gradient below line
  const fillD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        <defs>
          {/* Gradient for line stroke */}
          <linearGradient id="lineGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--accent-primary)" />
            <stop offset="100%" stopColor="var(--accent-secondary)" />
          </linearGradient>
          {/* Gradient for area fill under the curve */}
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padding + ratio * (height - 2 * padding);
          const gridVal = Math.round(maxVal * (1 - ratio));
          return (
            <g key={idx}>
              <line 
                x1={padding} 
                y1={y} 
                x2={width - padding} 
                y2={y} 
                stroke="rgba(255, 255, 255, 0.05)" 
                strokeDasharray="4 4" 
              />
              <text 
                x={padding - 5} 
                y={y + 4} 
                fill="var(--text-muted)" 
                fontSize="9" 
                textAnchor="end"
              >
                ${gridVal}
              </text>
            </g>
          );
        })}

        {/* Filled Area */}
        <path d={fillD} fill="url(#areaFill)" />

        {/* Highlighted Line */}
        <path 
          d={pathD} 
          fill="none" 
          stroke="url(#lineGlow)" 
          strokeWidth="3" 
          strokeLinecap="round" 
          style={{ filter: 'drop-shadow(0 0 6px rgba(59, 130, 246, 0.3))' }}
        />

        {/* Data Circles & Tooltips */}
        {points.map((p, idx) => (
          <g key={idx} style={{ cursor: 'pointer' }}>
            <circle 
              cx={p.x} 
              cy={p.y} 
              r="4" 
              fill="white" 
              stroke="var(--accent-primary)" 
              strokeWidth="2" 
            />
            {/* Tooltip Text (grows on hover) */}
            <text 
              x={p.x} 
              y={p.y - 10} 
              fill="var(--text-primary)" 
              fontSize="9" 
              fontWeight="bold" 
              textAnchor="middle"
            >
              ${Math.round(p.value)}
            </text>
            {/* Date label at bottom */}
            <text 
              x={p.x} 
              y={height - padding + 16} 
              fill="var(--text-secondary)" 
              fontSize="9" 
              textAnchor="middle"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Modern Occupancy bar indicators.
 */
export function SlotBarChart({ data }) {
  if (!data || data.length === 0) return <div style={{ color: 'var(--text-muted)' }}>No data.</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {data.map((item, idx) => {
        const percentage = Math.round((item.occupied / item.total) * 100) || 0;
        
        // Color mapping per space type
        const colors = {
          ev: 'var(--state-ev)',
          suv: 'var(--accent-secondary)',
          standard: 'var(--accent-primary)',
          compact: 'var(--state-available)'
        };

        const activeColor = colors[item.type] || 'var(--accent-primary)';

        return (
          <div key={idx} style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
              <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{item.type} Space Occupancy</span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {item.occupied} / {item.total} Slots ({percentage}%)
              </span>
            </div>
            
            {/* Custom Bar Container */}
            <div style={{
              width: '100%',
              height: '10px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '5px',
              overflow: 'hidden',
              border: '1px solid var(--border-glass)'
            }}>
              <div style={{
                width: `${percentage}%`,
                height: '100%',
                background: activeColor,
                borderRadius: '5px',
                transition: 'width 1s ease-out',
                boxShadow: `0 0 10px ${activeColor}`
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
