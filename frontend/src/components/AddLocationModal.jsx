import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, MapPin, Building2, Layers, DollarSign, CheckCircle, Navigation } from 'lucide-react';
import GeoParkingMap from './GeoParkingMap';

const SLOT_TYPES = ['standard', 'compact', 'suv', 'ev'];
const FLOOR_OPTIONS = [1, 2, 3, 4, 5];

const defaultForm = {
  name: '',
  type: 'standard',
  floor: 1,
  price_multiplier: 1.0,
  address: '',
  lat: '',
  lng: '',
  parking_area_id: '',
};

export default function AddLocationModal({ onClose, onSuccess }) {
  const { token, API_BASE } = useAuth();
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Parking Areas State
  const [parkingAreas, setParkingAreas] = useState([]);
  const [newAreaName, setNewAreaName] = useState('');
  const [isAddingNewArea, setIsAddingNewArea] = useState(false);

  const fetchParkingAreas = async () => {
    try {
      const res = await fetch(`${API_BASE}/parking-areas`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setParkingAreas(data);
      }
    } catch (err) {
      console.error('Error fetching parking areas:', err);
    }
  };

  useEffect(() => {
    fetchParkingAreas();
  }, [API_BASE, token]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) { setError('Slot name / location ID is required.'); return; }
    if (!form.address.trim()) { setError('Address is required for Google Maps navigation.'); return; }

    setLoading(true);
    try {
      let activeAreaId = form.parking_area_id;

      // Inline creation of parking area if requested
      if (isAddingNewArea) {
        if (!newAreaName.trim()) {
          setError('Please enter a name for the new parking area.');
          setLoading(false);
          return;
        }

        const areaRes = await fetch(`${API_BASE}/parking-areas/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: newAreaName.trim() })
        });

        const areaData = await areaRes.json();
        if (!areaRes.ok) {
          setError(areaData.error || 'Failed to create new parking area.');
          setLoading(false);
          return;
        }

        activeAreaId = areaData.parkingArea.id;
      }

      const payload = {
        name: form.name.trim(),
        type: form.type,
        floor: parseInt(form.floor),
        price_multiplier: parseFloat(form.price_multiplier) || 1.0,
        address: form.address.trim(),
        lat: form.lat ? parseFloat(form.lat) : null,
        lng: form.lng ? parseFloat(form.lng) : null,
        x_pos: Math.floor(Math.random() * 80) + 10,
        y_pos: Math.floor(Math.random() * 60) + 15,
        parking_area_id: activeAreaId ? parseInt(activeAreaId) : null
      };

      const res = await fetch(`${API_BASE}/slots/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to add location.');
      } else {
        setSuccess(true);
        setTimeout(() => {
          onSuccess && onSuccess(data);
          onClose();
        }, 1500);
      }
    } catch (err) {
      setError('Network error — could not reach server.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    background: 'var(--form-bg)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    transition: 'var(--transition-smooth)',
    outline: 'none'
  };

  const labelStyle = {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    marginBottom: '6px',
    display: 'block',
    fontFamily: 'var(--font-family-title)'
  };

  return (
    <div className="location-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-panel animate-slide" style={{
        width: '100%',
        maxWidth: '580px',
        maxHeight: '90vh',
        overflowY: 'auto',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-glass-glow)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.4)'
      }}>
        {/* Modal Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '24px 28px 16px',
          borderBottom: '1px solid var(--border-glass)',
          position: 'sticky', top: 0,
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(12px)',
          zIndex: 1
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              padding: '8px', borderRadius: '10px',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <MapPin size={18} color="white" />
            </div>
            <div>
              <h3 style={{ fontFamily: 'var(--font-family-title)', fontSize: '1.2rem', color: 'var(--text-primary)' }}>
                Add New Parking Location
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Create a new slot visible on the interactive map
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'var(--form-bg)', border: '1px solid var(--border-glass)',
              borderRadius: '50%', width: '36px', height: '36px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)', cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'var(--form-bg)'}
          >
            <X size={16} />
          </button>
        </div>

        {/* Success State */}
        {success && (
          <div style={{
            padding: '40px 28px', textAlign: 'center',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px'
          }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'rgba(16,185,129,0.15)', border: '2px solid var(--state-available)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'pulseGlow 1.5s infinite'
            }}>
              <CheckCircle size={32} color="var(--state-available)" />
            </div>
            <h4 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', fontFamily: 'var(--font-family-title)' }}>
              Location Added Successfully!
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              The new parking slot is now live on the map.
            </p>
          </div>
        )}

        {/* Form */}
        {!success && (
          <form onSubmit={handleSubmit} style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>

            {/* Row: Slot Name + Type */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}><Building2 size={13} style={{ marginRight: 4 }} />Slot Name / ID</label>
                <input
                  type="text"
                  placeholder="e.g. 301, A-12"
                  value={form.name}
                  onChange={e => handleChange('name', e.target.value)}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
              <div>
                <label style={labelStyle}>Space Type</label>
                <select
                  value={form.type}
                  onChange={e => handleChange('type', e.target.value)}
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  {SLOT_TYPES.map(t => (
                    <option key={t} value={t} style={{ textTransform: 'capitalize' }}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row: Parking Area + Price Multiplier */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}><Layers size={13} style={{ marginRight: 4 }} />Parking Area</label>
                <select
                  value={isAddingNewArea ? 'new' : form.parking_area_id}
                  onChange={e => {
                    const val = e.target.value;
                    if (val === 'new') {
                      setIsAddingNewArea(true);
                      handleChange('parking_area_id', '');
                    } else {
                      setIsAddingNewArea(false);
                      handleChange('parking_area_id', val);
                    }
                  }}
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="">Default (No Area)</option>
                  {parkingAreas.map(area => (
                    <option key={area.id} value={area.id}>{area.name}</option>
                  ))}
                  <option value="new" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>+ Add New Area...</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}><DollarSign size={13} style={{ marginRight: 4 }} />Price Multiplier</label>
                <input
                  type="number"
                  step="0.1" min="0.5" max="5.0"
                  placeholder="1.0"
                  value={form.price_multiplier}
                  onChange={e => handleChange('price_multiplier', e.target.value)}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
            </div>

            {/* Inline New Parking Area Creation Input */}
            {isAddingNewArea && (
              <div className="animate-slide" style={{
                background: 'rgba(59, 130, 246, 0.05)',
                border: '1px dashed var(--border-glass-glow)',
                borderRadius: 'var(--radius-sm)',
                padding: '14px 16px',
                marginTop: '-8px'
              }}>
                <label style={labelStyle}>New Parking Area Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rajawada Parking, Rajwada Palace"
                  value={newAreaName}
                  onChange={e => setNewAreaName(e.target.value)}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
            )}

            {/* Google Map Location Picker */}
            <div>
              <label style={labelStyle}>🗺️ Google Map Location Picker (Click/Drag Pin)</label>
              <div style={{ height: '220px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-glass)', marginBottom: '8px' }}>
                <GeoParkingMap 
                  mode="picker"
                  initialLat={form.lat ? parseFloat(form.lat) : 37.7749}
                  initialLng={form.lng ? parseFloat(form.lng) : -122.4194}
                  onLocationSelected={(address, lat, lng) => {
                    setForm(prev => ({
                      ...prev,
                      address: address,
                      lat: lat.toString(),
                      lng: lng.toString()
                    }));
                  }}
                />
              </div>
              <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                Click anywhere on the map or drag the pin. The street address and GPS coordinates will auto-resolve.
              </p>
            </div>

            {/* Address for Google Maps */}
            <div>
              <label style={labelStyle}><Navigation size={13} style={{ marginRight: 4 }} />Parking Address</label>
              <input
                type="text"
                placeholder="e.g. 1600 Amphitheatre Pkwy, Mountain View, CA"
                value={form.address}
                onChange={e => handleChange('address', e.target.value)}
                style={inputStyle}
                onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
              />
            </div>

            {/* Lat/Lng display */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Latitude</label>
                <input
                  type="number" step="any" placeholder="37.7749"
                  value={form.lat}
                  onChange={e => handleChange('lat', e.target.value)}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
              <div>
                <label style={labelStyle}>Longitude</label>
                <input
                  type="number" step="any" placeholder="-122.4194"
                  value={form.lng}
                  onChange={e => handleChange('lng', e.target.value)}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.15)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border-glass)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
            </div>

            {/* Type legend */}
            <div style={{
              background: 'var(--form-bg)',
              border: '1px solid var(--border-glass)',
              borderRadius: 'var(--radius-sm)',
              padding: '14px 16px',
              display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px'
            }}>
              {[
                { type: 'standard', rate: '$5.00', color: 'var(--accent-primary)' },
                { type: 'compact', rate: '$4.00', color: 'var(--state-ev)' },
                { type: 'suv', rate: '$6.00', color: 'var(--state-reserved)' },
                { type: 'ev', rate: '$7.00', color: 'var(--state-available)' },
              ].map(t => (
                <div key={t.type} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, color: t.color }}>{t.type}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{t.rate}/hr base</div>
                </div>
              ))}
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.25)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 14px',
                fontSize: '0.85rem',
                color: 'var(--state-occupied)'
              }}>
                ⚠ {error}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px', paddingTop: '4px' }}>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary"
                style={{ flex: 1, padding: '12px' }}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 2, padding: '12px' }}
                disabled={loading}
              >
                {loading ? 'Adding Location...' : (
                  <><MapPin size={16} /> Add Parking Location</>
                )}
              </button>
            </div>

          </form>
        )}
      </div>
    </div>
  );
}
