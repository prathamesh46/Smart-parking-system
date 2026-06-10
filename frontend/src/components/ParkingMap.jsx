import React, { useState } from 'react';
import { getAreaLabel } from '../utils/areaLabel';
import { Zap, AlertTriangle, CheckCircle, ShieldAlert, Award, Search, Filter } from 'lucide-react';
import GeoParkingMap from './GeoParkingMap';

export default function ParkingMap({ slots, onSelectSlot, selectedSlot }) {
  const [selectedAreaKey, setSelectedAreaKey] = useState('');
  const [viewMode, setViewMode] = useState('floor'); // 'floor' or 'geo'
  
  // Search Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'standard', 'compact', 'suv', 'ev'
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'available', 'occupied', 'maintenance'

  // Get unique parking areas dynamically from slots list
  const getSlotAreaKey = (slot) => {
    return slot.parking_area_id ? `area_${slot.parking_area_id}` : `floor_${slot.floor}`;
  };

  // Group unique areas present in active slots
  const uniqueAreas = [];
  const seenAreas = new Set();
  slots.forEach(slot => {
    const key = getSlotAreaKey(slot);
    if (!seenAreas.has(key)) {
      seenAreas.add(key);
      uniqueAreas.push({
        key,
        label: getAreaLabel(slot),
        parking_area_id: slot.parking_area_id,
        floor: slot.floor
      });
    }
  });

  // Sort areas: standard floors first, then custom areas alphabetically
  uniqueAreas.sort((a, b) => {
    if (a.parking_area_id && !b.parking_area_id) return 1;
    if (!a.parking_area_id && b.parking_area_id) return -1;
    return a.label.localeCompare(b.label);
  });

  // Fallback to the first unique area if not set or if no longer in the list
  const activeAreaKey = selectedAreaKey || (uniqueAreas[0]?.key || '');

  // Filter slots for current parking area
  const floorSlots = slots.filter(slot => getSlotAreaKey(slot) === activeAreaKey);

  const getSlotColor = (status) => {
    switch (status) {
      case 'available': return 'var(--state-available)';
      case 'occupied': return 'var(--state-occupied)';
      case 'reserved': return 'var(--state-reserved)';
      case 'maintenance': return 'var(--state-maintenance)';
      default: return 'var(--text-secondary)';
    }
  };

  const getSlotBg = (status, isSelected) => {
    if (isSelected) return 'rgba(59, 130, 246, 0.35)';
    switch (status) {
      case 'available': return 'rgba(16, 185, 129, 0.15)';
      case 'occupied': return 'rgba(239, 68, 68, 0.18)';
      case 'reserved': return 'rgba(245, 158, 11, 0.18)';
      case 'maintenance': return 'rgba(107, 114, 128, 0.18)';
      default: return 'rgba(255, 255, 255, 0.08)';
    }
  };

  const getSlotBorder = (slot, isSelected) => {
    if (isSelected) return '3px solid var(--accent-primary)';
    if (slot.status === 'available') {
      if (slot.type === 'ev') return '2px solid var(--state-ev)';
      return '2px solid var(--state-available)';
    }
    if (slot.status === 'occupied') return '2px solid var(--state-occupied)';
    if (slot.status === 'reserved') return '2px solid var(--state-reserved)';
    return `1.5px solid rgba(255, 255, 255, 0.25)`;
  };

  const getSlotShadow = (slot, isSelected) => {
    if (isSelected) return '0 0 28px rgba(59, 130, 246, 0.9), inset 0 0 14px rgba(59, 130, 246, 0.45)';
    if (slot.status === 'available') {
      if (slot.type === 'ev') return '0 0 18px rgba(6, 182, 212, 0.65), inset 0 0 8px rgba(6,182,212,0.12)';
      return '0 0 18px rgba(16, 185, 129, 0.65), inset 0 0 8px rgba(16,185,129,0.12)';
    }
    if (slot.status === 'reserved') return '0 0 14px rgba(245, 158, 11, 0.5)';
    if (slot.status === 'occupied') return '0 0 10px rgba(239, 68, 68, 0.35)';
    return 'none';
  };

  // Check if a slot matches active search filters
  const matchesFilters = (slot) => {
    // 1. Search Query (matches slot name, e.g., '101')
    if (searchQuery.trim() && !slot.name.includes(searchQuery.trim())) {
      return false;
    }
    // 2. Space Type
    if (filterType !== 'all' && slot.type !== filterType) {
      return false;
    }
    // 3. Sensor Status
    if (filterStatus !== 'all' && slot.status !== filterStatus) {
      return false;
    }
    return true;
  };

  return (
    <div className="glass-panel" style={{ padding: '30px', position: 'relative', width: '100%' }}>
      
      {/* Floor selector & Legend */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '20px',
        marginBottom: '20px'
      }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-family-title)', marginBottom: '6px' }}>
            Interactive Parking Lot
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {viewMode === 'floor' 
              ? 'Use the smart search filter bar below to immediately locate charging ports or available bays.'
              : 'Interact with the geographical Google Map below to select available spaces and get live navigation.'}
          </p>
        </div>

        {/* View & Floor Switchers */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* View Switcher */}
          <div style={{
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.05)',
            padding: '4px',
            borderRadius: '20px',
            border: '1px solid var(--border-glass)'
          }}>
            <button
              onClick={() => setViewMode('floor')}
              style={{
                padding: '8px 20px',
                borderRadius: '16px',
                fontSize: '0.85rem',
                fontWeight: 600,
                background: viewMode === 'floor' ? 'var(--accent-primary)' : 'transparent',
                color: viewMode === 'floor' ? '#ffffff' : 'var(--text-secondary)',
                transition: 'var(--transition-smooth)'
              }}
            >
              Floor Plan
            </button>
            <button
              onClick={() => setViewMode('geo')}
              style={{
                padding: '8px 20px',
                borderRadius: '16px',
                fontSize: '0.85rem',
                fontWeight: 600,
                background: viewMode === 'geo' ? 'var(--accent-primary)' : 'transparent',
                color: viewMode === 'geo' ? '#ffffff' : 'var(--text-secondary)',
                transition: 'var(--transition-smooth)'
              }}
            >
              Google Map
            </button>
          </div>

          {/* Parking Area Switcher */}
          {viewMode === 'floor' && uniqueAreas.length > 0 && (
            <div style={{
              display: 'flex',
              background: 'rgba(255, 255, 255, 0.05)',
              padding: '4px',
              borderRadius: '20px',
              border: '1px solid var(--border-glass)',
              flexWrap: 'wrap',
              gap: '4px'
            }}>
              {uniqueAreas.map(area => (
                <button
                  key={area.key}
                  onClick={() => setSelectedAreaKey(area.key)}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '16px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    background: activeAreaKey === area.key ? 'var(--accent-primary)' : 'transparent',
                    color: activeAreaKey === area.key ? '#ffffff' : 'var(--text-secondary)',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  {area.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {viewMode === 'floor' ? (
        <>
          {/* FUTURISTIC SEARCH & FILTER HUD BAR */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            marginBottom: '20px',
            padding: '16px',
            background: 'rgba(0,0,0,0.15)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-sm)'
          }}>
            {/* Slot Name Search */}
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', borderRadius: '6px', padding: '0 12px' }}>
              <Search size={16} color="var(--text-secondary)" style={{ marginRight: '8px' }} />
              <input
                type="text"
                placeholder="Search bay number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.85rem',
                  padding: '8px 0',
                  width: '100%'
                }}
              />
            </div>

            {/* Space Type Selection */}
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', borderRadius: '6px', padding: '0 12px' }}>
              <Zap size={16} color="var(--text-secondary)" style={{ marginRight: '8px' }} />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.85rem',
                  padding: '8px 0',
                  width: '100%',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="all" style={{ background: 'var(--bg-secondary)' }}>All Space Types</option>
                <option value="standard" style={{ background: 'var(--bg-secondary)' }}>Standard Spaces</option>
                <option value="compact" style={{ background: 'var(--bg-secondary)' }}>Compact Spaces</option>
                <option value="suv" style={{ background: 'var(--bg-secondary)' }}>SUV Spaces</option>
                <option value="ev" style={{ background: 'var(--bg-secondary)' }}>EV Charging Slots</option>
              </select>
            </div>

            {/* Availability Filter */}
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', borderRadius: '6px', padding: '0 12px' }}>
              <Filter size={16} color="var(--text-secondary)" style={{ marginRight: '8px' }} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.85rem',
                  padding: '8px 0',
                  width: '100%',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="all" style={{ background: 'var(--bg-secondary)' }}>All Availabilities</option>
                <option value="available" style={{ background: 'var(--bg-secondary)' }}>Available Only</option>
                <option value="occupied" style={{ background: 'var(--bg-secondary)' }}>Occupied Only</option>
                <option value="maintenance" style={{ background: 'var(--bg-secondary)' }}>Maintenance Only</option>
              </select>
            </div>
          </div>

          {/* Map Legend */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            padding: '12px 20px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '30px',
            fontSize: '0.85rem',
            border: '1px solid var(--border-glass)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--state-available)' }} />
              <span>Available</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--state-occupied)' }} />
              <span>Occupied</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--state-reserved)' }} />
              <span>Reserved</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--state-maintenance)' }} />
              <span>Maintenance</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
              <Zap size={14} color="var(--state-ev)" />
              <span style={{ color: 'var(--state-ev)', fontWeight: 500 }}>EV Charging Slot</span>
            </div>
          </div>

          {/* The Visual Parking Lot Layout */}
          <div style={{
            position: 'relative',
            height: `${(() => {
              const maxY = floorSlots.reduce((max, slot) => {
                const y = parseInt(slot.y_pos);
                return isNaN(y) ? max : Math.max(max, y);
              }, 65);
              return 420 + Math.max(0, Math.floor((maxY - 65) / 50)) * 150;
            })()}px`,
            background: 'rgba(10, 14, 23, 0.8)',
            borderRadius: 'var(--radius-md)',
            border: '2px dashed rgba(255, 255, 255, 0.05)',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.02) 1px, transparent 0)',
            backgroundSize: '24px 24px',
            overflow: 'hidden'
          }}>
            {/* Driveways */}
            <div style={{
              position: 'absolute',
              top: '38%',
              left: '5%',
              right: '5%',
              height: '24%',
              background: 'rgba(255, 255, 255, 0.02)',
              borderTop: '1px dashed rgba(255, 255, 255, 0.1)',
              borderBottom: '1px dashed rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(255, 255, 255, 0.15)',
              fontSize: '0.8rem',
              fontFamily: 'monospace',
              letterSpacing: '0.4em'
            }}>
              ➔ ➔ ➔   ONE WAY DRIVEWAY   ➔ ➔ ➔
            </div>

            {/* Render Slots Map absolutely positioned */}
            {floorSlots.map((slot) => {
              const isSelected = selectedSlot && selectedSlot.id === slot.id;
              const statusColor = getSlotColor(slot.status);
              const bgStyle = getSlotBg(slot.status, isSelected);
              const borderStyle = getSlotBorder(slot, isSelected);
              const shadowStyle = getSlotShadow(slot, isSelected);
              
              const activeFilterMatch = matchesFilters(slot);

              return (
                <div
                  key={slot.id}
                  className={`parking-slot-card ${slot.type === 'ev' && slot.status === 'available' ? 'ev-glow' : ''}`}
                  onClick={() => activeFilterMatch && slot.status === 'available' && onSelectSlot(slot)}
                  style={{
                    position: 'absolute',
                    left: `${slot.x_pos}%`,
                    top: `${slot.y_pos}%`,
                    width: '75px',
                    height: '110px',
                    background: bgStyle,
                    border: borderStyle,
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '9px',
                    boxShadow: shadowStyle,
                    opacity: !activeFilterMatch ? 0.12 : (slot.status === 'available' ? 1 : 0.78),
                    pointerEvents: !activeFilterMatch ? 'none' : 'auto',
                    transform: isSelected ? 'scale(1.1)' : 'scale(1)',
                    zIndex: isSelected ? 50 : 10,
                    cursor: !activeFilterMatch ? 'not-allowed' : (slot.status === 'available' ? 'pointer' : 'not-allowed'),
                    transition: 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)'
                  }}
                >
                  {/* Slot Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: '800', fontFamily: 'monospace', color: 'white' }}>
                      {slot.name}
                    </span>
                    {slot.type === 'ev' && (
                      <Zap 
                        size={13} 
                        color={slot.status === 'available' ? 'var(--state-ev)' : 'var(--text-secondary)'} 
                        style={{ filter: slot.status === 'available' ? 'drop-shadow(0 0 4px var(--state-ev))' : 'none' }}
                      />
                    )}
                  </div>

                  {/* Slot Center Type Label */}
                  <div style={{ 
                    fontSize: '0.8rem', 
                    textTransform: 'uppercase', 
                    color: slot.type === 'ev' ? 'var(--state-ev)' : 'rgba(255, 255, 255, 0.85)',
                    fontWeight: 800,
                    textAlign: 'center',
                    letterSpacing: '0.05em'
                  }}>
                    {slot.type}
                  </div>

                  {/* Slot Status Indicator */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <div style={{
                      width: '9px',
                      height: '9px',
                      borderRadius: '50%',
                      background: statusColor,
                      boxShadow: slot.status !== 'maintenance' ? `0 0 8px ${statusColor}` : 'none',
                      flexShrink: 0
                    }} />
                    <span style={{
                      fontSize: '0.65rem',
                      textTransform: 'capitalize',
                      color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                      fontWeight: 700
                    }}>
                      {slot.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile/Quick Hint */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '16px', alignItems: 'center' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-primary)', animation: 'pulseGlow 2s infinite' }} />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Quick Hint: choose "EV Charging slots" inside the selector above to immediately isolate and outline bays supporting EV batteries.
            </span>
          </div>
        </>
      ) : (
        <div className="animate-fade" style={{
          height: '480px',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          border: '2px solid var(--border-glass-glow)',
          boxShadow: '0 0 30px rgba(99,102,241,0.15), 0 8px 32px rgba(0,0,0,0.4)'
        }}>
          <GeoParkingMap 
            mode="explore"
            slots={slots}
            onSelectSlot={onSelectSlot}
            selectedSlot={selectedSlot}
          />
        </div>
      )}
    </div>
  );
}
