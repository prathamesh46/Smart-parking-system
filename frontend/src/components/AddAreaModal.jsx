import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, MapPin } from 'lucide-react';

export default function AddAreaModal({ onClose, onSuccess }) {
  const { token, API_BASE } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async e => {
    e.preventDefault();
    if (!name.trim()) { setError('Area name required'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/parking-areas/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: name.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create area');
      } else {
        onSuccess && onSuccess(data);
        onClose();
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="location-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', borderRadius: 'var(--radius-lg)', padding: '24px', border: '1px solid var(--border-glass-glow)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-family-title)', fontSize: '1.2rem' }}>Add New Parking Area</h3>
          <button onClick={onClose} style={{ background: 'var(--form-bg)', border: '1px solid var(--border-glass)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <X size={14} />
          </button>
        </div>
        {error && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', padding: '8px', marginBottom: '8px', color: 'var(--state-occupied)' }}>{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Area Name</label>
          <input
            type="text"
            placeholder="e.g. Rajawada Parking, Central Plaza"
            value={name}
            onChange={e => setName(e.target.value)}
            style={{ width: '100%', padding: '10px', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-sm)', background: 'var(--form-bg)', color: 'var(--text-primary)' }}
          />
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Adding...' : (<><MapPin size={14} /> Add Area</>)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
