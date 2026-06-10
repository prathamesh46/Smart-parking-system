import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { RevenueLineChart, SlotBarChart } from '../components/StatsChart';
import AddLocationModal from '../components/AddLocationModal';
import AddAreaModal from '../components/AddAreaModal';
import GeoParkingMap from '../components/GeoParkingMap';
import {
  Calendar, Clock, DollarSign, Activity, Users, Award, Percent, Settings,
  Sparkles, Receipt, Zap, AlertTriangle, CheckCircle, Trash2, MapPin,
  Plus, Navigation, ExternalLink
} from 'lucide-react';

// Helper: build a Google Maps directions URL from an address string
function buildMapsUrl(address, lat, lng) {
  if (lat && lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  if (address) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  }
  return null;
}

export default function DashboardPage({ onViewReceipt, refreshTrigger, notifications = [], onNotificationRead, onClearNotifications }) {
  const { user, token, API_BASE } = useAuth();

  // User Data
  const [userBookings, setUserBookings] = useState([]);
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState(null);

  // EV Battery Charge state simulator
  const [evBatteryPercentage, setEvBatteryPercentage] = useState(38);

  // Admin Data
  const [adminMetrics, setAdminMetrics] = useState(null);
  const [adminSlots, setAdminSlots] = useState([]);
  const [adminLoading, setAdminLoading] = useState(true);
  const [adminError, setAdminError] = useState(null);

  // Owner Data
  const [ownerMetrics, setOwnerMetrics] = useState(null);
  const [ownerSlots, setOwnerSlots] = useState([]);
  const [ownerBookings, setOwnerBookings] = useState([]);
  const [ownerLoading, setOwnerLoading] = useState(true);
  const [ownerError, setOwnerError] = useState(null);

  const [updatingSlotId, setUpdatingSlotId] = useState(null);
  const [deletingSlotId, setDeletingSlotId] = useState(null);

  // Add Location Modal
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [showAddArea, setShowAddArea] = useState(false);

  // Simulate EV charging tick
  useEffect(() => {
    if (user?.role !== 'user') return;
    const interval = setInterval(() => {
      setEvBatteryPercentage(prev => {
        if (prev >= 98) return 25;
        return prev + 1;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchUserData = async () => {
    if (user?.role !== 'user') return;
    setUserLoading(true);
    setUserError(null);
    try {
      const response = await fetch(`${API_BASE}/dashboard/user`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUserBookings(data.bookings);
      } else {
        setUserError('Failed to fetch dashboard data.');
      }
    } catch (err) {
      setUserError('Network error loading dashboard.');
    } finally {
      setUserLoading(false);
    }
  };

  const fetchAdminData = async () => {
    if (user?.role !== 'admin') return;
    setAdminLoading(true);
    setAdminError(null);
    try {
      const [metricsRes, slotsRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard/admin`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/slots`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      if (metricsRes.ok && slotsRes.ok) {
        setAdminMetrics(await metricsRes.json());
        setAdminSlots(await slotsRes.json());
      } else {
        setAdminError('Failed to fetch admin console metrics.');
      }
    } catch (err) {
      setAdminError('Network error loading admin stats.');
    } finally {
      setAdminLoading(false);
    }
  };

  const fetchOwnerData = async () => {
    if (user?.role !== 'owner') return;
    setOwnerLoading(true);
    setOwnerError(null);
    try {
      const [ownerRes, slotsRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard/owner`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/slots`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      if (ownerRes.ok && slotsRes.ok) {
        const ownerData = await ownerRes.json();
        const allSlots = await slotsRes.json();
        setOwnerMetrics(ownerData);
        setOwnerBookings(ownerData.bookings || []);
        setOwnerSlots(allSlots.filter(s => s.owner_id && Number(s.owner_id) === Number(user.id)));
      } else {
        setOwnerError('Failed to fetch owner metrics.');
      }
    } catch (err) {
      setOwnerError('Network error loading owner stats.');
    } finally {
      setOwnerLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchUserData();
    fetchAdminData();
    fetchOwnerData();
  }, [user, token, refreshTrigger]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking? A full refund will be processed.')) return;
    try {
      const response = await fetch(`${API_BASE}/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchUserData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to cancel reservation');
      }
    } catch (err) {
      alert('Error connecting to backend server.');
    }
  };

  const handleAdminUpdateSlotStatus = async (slotId, newStatus) => {
    setUpdatingSlotId(slotId);
    try {
      const response = await fetch(`${API_BASE}/slots/${slotId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        fetchAdminData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to override slot status');
      }
    } catch (err) {
      alert('Connection error updating slot status');
    } finally {
      setUpdatingSlotId(null);
    }
  };

  const handleDeleteSlot = async (slotId, slotName) => {
    if (!window.confirm(`Permanently remove Slot ${slotName}? This cannot be undone.`)) return;
    setDeletingSlotId(slotId);
    try {
      const response = await fetch(`${API_BASE}/slots/${slotId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        fetchAdminData();
      } else {
        alert(data.error || 'Failed to delete slot');
      }
    } catch (err) {
      alert('Connection error deleting slot');
    } finally {
      setDeletingSlotId(null);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  // ─────────────────────────────────────────────
  // USER VIEW
  // ─────────────────────────────────────────────
  if (user?.role === 'user') {
    const activeBooking = userBookings.find(b => b.status === 'active');
    const unreadNotifications = notifications.filter(n => !n.is_read);
    const circumference = 2 * Math.PI * 45;
    const strokeDashoffset = circumference - (evBatteryPercentage / 100) * circumference;

    return (
      <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '30px', textAlign: 'left' }}>

        {/* Banner */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)' }}>
              Welcome back, {user.name}!
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Manage active tickets and review past parking history.
            </p>
          </div>
          <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 24px' }}>
            <Award size={20} color="var(--state-reserved)" />
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Loyalty Tier</div>
              <div style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>VIP Gold Driver</div>
            </div>
          </div>
        </div>

        {/* Admin Cancellation Warnings */}
        {unreadNotifications.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {unreadNotifications.map(n => (
              <div key={n.id} className="glass-panel" style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                padding: '16px 24px',
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', gap: '20px',
                animation: 'shake 0.5s'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <AlertTriangle size={24} color="var(--state-occupied)" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>{n.message}</span>
                </div>
                <button
                  onClick={() => onNotificationRead(n.id)}
                  style={{
                    background: 'var(--form-bg)', border: '1px solid var(--border-glass)',
                    padding: '6px 12px', borderRadius: '4px',
                    fontSize: '0.8rem', color: 'var(--text-primary)',
                    display: 'flex', alignItems: 'center', gap: '4px'
                  }}
                >
                  <CheckCircle size={14} color="var(--state-available)" /> Acknowledge Alert
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Active Reservation */}
        {activeBooking && (
          <div className="glass-panel animate-slide" style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(139,92,246,0.12))',
            border: '1px solid var(--border-glass-glow)',
            padding: '30px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '30px', alignItems: 'center'
          }}>
            <div>
              <span className="badge badge-ev" style={{ marginBottom: '8px' }}>Active Reservation</span>
              <h3 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)' }}>
                {activeBooking.parking_area_name || `Floor ${activeBooking.floor}`} / Slot {activeBooking.slot_name}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px' }}>
                Valid from {formatDate(activeBooking.start_time)} to {formatDate(activeBooking.end_time)}
              </p>

              {/* Google Maps Navigate Button */}
              {(activeBooking.address || activeBooking.lat) && (() => {
                const mapsUrl = buildMapsUrl(activeBooking.address, activeBooking.lat, activeBooking.lng);
                return mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="maps-btn"
                    style={{ marginTop: '14px', display: 'inline-flex' }}
                  >
                    <Navigation size={14} /> Navigate with Google Maps <ExternalLink size={12} />
                  </a>
                ) : null;
              })()}

              <div style={{ display: 'flex', gap: '12px', marginTop: '18px' }}>
                <button onClick={() => onViewReceipt(activeBooking)} className="btn btn-primary"
                  style={{ padding: '10px 20px', fontSize: '0.9rem' }}>
                  <Receipt size={16} /> View QR Ticket
                </button>
                <button onClick={() => handleCancelBooking(activeBooking.id)} className="btn btn-secondary"
                  style={{ padding: '10px 20px', fontSize: '0.9rem', color: 'var(--state-occupied)', border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.05)' }}>
                  Cancel Space
                </button>
              </div>
            </div>

            {/* Geographical Route Map Directions */}
            <div className="glass-panel" style={{
              height: '180px',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              border: '1px solid var(--border-glass)'
            }}>
              <GeoParkingMap 
                mode="route"
                routeEndLat={activeBooking.lat}
                routeEndLng={activeBooking.lng}
                initialLat={activeBooking.lat || 37.7749}
                initialLng={activeBooking.lng || -122.4194}
              />
            </div>

            {/* EV Speedometer or Standard */}
            {activeBooking.slot_type === 'ev' ? (
              <div className="glass-panel" style={{
                padding: '20px', background: 'rgba(0,0,0,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: '20px', borderRadius: 'var(--radius-md)'
              }}>
                <div className="ev-speedometer-circle">
                  <svg width="120" height="120" className="ev-speedometer-svg">
                    <circle cx="60" cy="60" r="45" className="ev-speedometer-bg" />
                    <circle cx="60" cy="60" r="45" className="ev-speedometer-fill"
                      strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                      filter="drop-shadow(0 0 4px var(--state-ev))"
                    />
                  </svg>
                  <div style={{
                    position: 'absolute', top: '50%', left: '50%',
                    transform: 'translate(-50%, -50%)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center'
                  }}>
                    <Zap size={24} color="var(--state-ev)"
                      style={{ filter: 'drop-shadow(0 0 4px var(--state-ev))', animation: 'pulseGlow 1.5s infinite' }} />
                    <span style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '2px' }}>
                      {evBatteryPercentage}%
                    </span>
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Sensor Connection</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--state-available)' }}>Connected Live</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>Charging Power</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>22kW Fast DC</div>
                </div>
              </div>
            ) : (
              <div className="glass-panel" style={{
                padding: '24px', background: 'rgba(0,0,0,0.1)',
                textAlign: 'center', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)'
              }}>
                <Activity size={32} color="var(--accent-primary)" style={{ marginBottom: '10px' }} />
                <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>Standard Space Sensor</h4>
                <p style={{ fontSize: '0.75rem' }}>Automated slot lock active. Barrier gates will read your license plate or QR code on entry.</p>
              </div>
            )}
          </div>
        )}

        {/* Booking History Table */}
        <div className="glass-panel" style={{ padding: '30px' }}>
          <h3 style={{ fontSize: '1.3rem', fontFamily: 'var(--font-family-title)', marginBottom: '20px', color: 'var(--text-primary)' }}>
            Parking Logs
          </h3>
          {userLoading && <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>Loading parking records...</div>}
          {userError && <div style={{ color: 'var(--state-occupied)' }}>{userError}</div>}
          {!userLoading && userBookings.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              No bookings logged. Go to "Explore" and select a parking spot to get started!
            </div>
          )}
          {userBookings.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '12px' }}>Slot</th>
                    <th style={{ padding: '12px' }}>Area / Floor</th>
                    <th style={{ padding: '12px' }}>Type</th>
                    <th style={{ padding: '12px' }}>Timing Schedule</th>
                    <th style={{ padding: '12px' }}>Amount</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {userBookings.map(b => (
                    <tr key={b.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                      <td style={{ padding: '16px 12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Slot {b.slot_name}</td>
                      <td style={{ padding: '16px 12px', color: 'var(--text-primary)' }}>{b.parking_area_name || (b.floor === 1 ? 'Rajawada Parking' : `Floor ${b.floor}`)}</td>
                      <td style={{ padding: '16px 12px', textTransform: 'capitalize', color: 'var(--text-primary)' }}>{b.slot_type}</td>
                      <td style={{ padding: '16px 12px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {formatDate(b.start_time)} - {formatDate(b.end_time)}
                      </td>
                      <td style={{ padding: '16px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>${b.total_amount}</td>
                      <td style={{ padding: '16px 12px' }}>
                        <span className={`badge badge-${b.status === 'active' ? 'ev' : (b.status === 'completed' ? 'available' : 'occupied')}`}>
                          {b.status}
                        </span>
                      </td>
                      <td style={{ padding: '16px 12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                          {/* Google Maps button per booking if address exists */}
                          {b.address && (() => {
                            const mapsUrl = buildMapsUrl(b.address, b.lat, b.lng);
                            return mapsUrl ? (
                              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-btn">
                                <Navigation size={12} /> Navigate
                              </a>
                            ) : null;
                          })()}
                          {b.status !== 'cancelled' ? (
                            <button
                              onClick={() => onViewReceipt(b)}
                              style={{
                                background: 'var(--form-bg)', border: '1px solid var(--border-glass)',
                                padding: '6px 12px', borderRadius: '4px',
                                fontSize: '0.8rem', color: 'var(--text-primary)', cursor: 'pointer'
                              }}
                            >
                              View Ticket
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Refunded</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────
  // ADMIN VIEW
  // ─────────────────────────────────────────────
  if (user?.role === 'admin') {
    const metrics = adminMetrics?.metrics;

    return (
      <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '40px', textAlign: 'left' }}>

        {/* Add Location Modal */}
        {showAddLocation && (
          <AddLocationModal
            onClose={() => setShowAddLocation(false)}
            onSuccess={() => { setShowAddLocation(false); fetchAdminData(); }}
          />
        )}
        {showAddArea && (
          <AddAreaModal
            onClose={() => setShowAddArea(false)}
            onSuccess={() => { setShowAddArea(false); fetchAdminData(); }}
          />
        )}

        {/* Banner */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-family-title)', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)' }}>
              <Settings size={28} color="var(--accent-secondary)" /> Smart Parking Admin Console
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Monitor real-time parking metrics, view revenue history, and manage parking locations.
            </p>
          </div>
          <button
            id="add-location-btn"
            onClick={() => setShowAddLocation(true)}
            className="btn btn-primary"
            style={{ padding: '12px 24px', gap: '8px' }}
          >
            <Plus size={18} /> Add Parking Location
          </button>
          <button
            id="add-area-btn"
            onClick={() => setShowAddArea(true)}
            className="btn btn-secondary"
            style={{ padding: '12px 24px', gap: '8px', marginLeft: '8px' }}
          >
            <Plus size={18} /> Add Parking Area
          </button>
        </div>

        {adminLoading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Analyzing database metrics...</div>}
        {adminError && <div style={{ color: 'var(--state-occupied)' }}>{adminError}</div>}

        {/* 1. Metrics Cards */}
        {metrics && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {[
              { icon: <Activity size={24} />, label: 'Occupancy Rate', value: `${metrics.occupancyRate}%`, color: 'var(--accent-primary)', bg: 'rgba(59,130,246,0.1)' },
              { icon: <Percent size={24} />, label: 'Active Reservations', value: `${metrics.activeBookings} Slots`, color: 'var(--state-ev)', bg: 'rgba(6,182,212,0.1)' },
              { icon: <DollarSign size={24} />, label: 'Total Revenue', value: `$${metrics.totalRevenue}`, color: 'var(--accent-secondary)', bg: 'rgba(139,92,246,0.1)' },
              { icon: <Users size={24} />, label: 'Total Registered Drivers', value: metrics.usersCount, color: 'var(--state-available)', bg: 'rgba(16,185,129,0.1)' },
            ].map(card => (
              <div key={card.label} className="glass-panel" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ padding: '12px', background: card.bg, color: card.color, borderRadius: '12px' }}>{card.icon}</div>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{card.label}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{card.value}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 2. Charts */}
        {adminMetrics && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px' }}>
            <div className="glass-panel" style={{ padding: '30px' }}>
              <h3 style={{ fontSize: '1.15rem', fontFamily: 'var(--font-family-title)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
                <Sparkles size={16} color="var(--accent-secondary)" /> 7-Day Revenue Trend
              </h3>
              <RevenueLineChart data={adminMetrics.historicalSales} />
            </div>
            <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: '1.15rem', fontFamily: 'var(--font-family-title)', marginBottom: '20px', color: 'var(--text-primary)' }}>
                Occupancy Ratio By Space Type
              </h3>
              <SlotBarChart data={adminMetrics.occupancyByType} />
            </div>
          </div>
        )}

        {/* 3. Slot Manager Table */}
        <div className="glass-panel" style={{ padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={20} color="var(--accent-primary)" /> Parking Location Manager
            </h3>
            <button
              onClick={() => setShowAddLocation(true)}
              className="btn btn-secondary"
              style={{ padding: '8px 16px', fontSize: '0.85rem', gap: '6px' }}
            >
              <Plus size={15} /> Add New Location
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                  <th style={{ padding: '12px' }}>Slot Name</th>
                  <th style={{ padding: '12px' }}>Area / Floor</th>
                  <th style={{ padding: '12px' }}>Type</th>
                  <th style={{ padding: '12px' }}>Price ×</th>
                  <th style={{ padding: '12px' }}>Address / Maps</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {adminSlots.map(slot => {
                  const mapsUrl = buildMapsUrl(slot.address, slot.lat, slot.lng);
                  return (
                    <tr key={slot.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                      <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Slot {slot.name}</td>
                      <td style={{ padding: '12px', color: 'var(--text-primary)' }}>{slot.parking_area_name || `Floor ${slot.floor}`}</td>
                      <td style={{ padding: '12px', textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{slot.type}</td>
                      <td style={{ padding: '12px', color: 'var(--text-primary)' }}>×{slot.price_multiplier}</td>
                      <td style={{ padding: '12px' }}>
                        {mapsUrl ? (
                          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-btn">
                            <Navigation size={12} /> Navigate
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No address set</span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className={`badge badge-${slot.status}`}>{slot.status}</span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                          <select
                            value={slot.status}
                            disabled={updatingSlotId === slot.id}
                            onChange={e => handleAdminUpdateSlotStatus(slot.id, e.target.value)}
                            style={{
                              background: 'var(--bg-secondary)', color: 'var(--text-primary)',
                              border: '1px solid var(--border-glass)',
                              padding: '6px 10px', borderRadius: '4px',
                              fontSize: '0.8rem', cursor: 'pointer'
                            }}
                          >
                            <option value="available">Make Available</option>
                            <option value="occupied">Set Occupied</option>
                            <option value="reserved">Set Reserved</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                          <button
                            onClick={() => handleDeleteSlot(slot.id, slot.name)}
                            disabled={deletingSlotId === slot.id}
                            title="Delete Slot"
                            style={{
                              background: 'rgba(239,68,68,0.08)',
                              border: '1px solid rgba(239,68,68,0.2)',
                              color: 'var(--state-occupied)',
                              padding: '6px 8px', borderRadius: '4px',
                              display: 'flex', alignItems: 'center',
                              cursor: 'pointer', transition: 'var(--transition-smooth)'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    );
  }

  const handleOwnerDeleteSlot = async (slotId, slotName) => {
    if (!window.confirm(`Remove your parking slot "${slotName}" from the platform? This cannot be undone.`)) return;
    setDeletingSlotId(slotId);
    try {
      const response = await fetch(`${API_BASE}/slots/${slotId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        fetchOwnerData();
      } else {
        alert(data.error || 'Failed to delete slot');
      }
    } catch (err) {
      alert('Connection error deleting slot');
    } finally {
      setDeletingSlotId(null);
    }
  };

  // ─────────────────────────────────────────────
  // OWNER VIEW
  // ─────────────────────────────────────────────
  if (user?.role === 'owner') {
    const totalEarnings = ownerMetrics?.metrics?.totalRevenue ?? 0;
    const totalBookings = ownerBookings.length;
    const activeBookingsCount = ownerMetrics?.metrics?.activeBookings ?? 0;
    const slotsCount = ownerSlots.length;

    return (
      <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '36px', textAlign: 'left' }}>

        {/* Add Location Modal */}
        {showAddLocation && (
          <AddLocationModal
            onClose={() => setShowAddLocation(false)}
            onSuccess={() => { setShowAddLocation(false); fetchOwnerData(); }}
          />
        )}

        {/* Banner */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
              <div style={{
                background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                padding: '10px', borderRadius: '12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <MapPin size={22} color="white" />
              </div>
              <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)' }}>
                Owner Portal
              </h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', paddingLeft: '52px' }}>
              Welcome back, <strong style={{ color: 'var(--accent-primary)' }}>{user.name}</strong>. Manage your parking locations and track earnings below.
            </p>
          </div>
          <button
            id="owner-add-location-btn"
            onClick={() => setShowAddLocation(true)}
            className="btn btn-primary"
            style={{ padding: '12px 24px', gap: '8px' }}
          >
            <Plus size={18} /> List New Parking Space
          </button>
        </div>

        {ownerLoading && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading your portfolio...</div>}
        {ownerError && <div style={{ color: 'var(--state-occupied)' }}>{ownerError}</div>}

        {/* KPI Cards */}
        {!ownerLoading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {[
              {
                icon: <DollarSign size={24} />,
                label: 'Total Earnings',
                value: `$${Number(totalEarnings).toFixed(2)}`,
                color: 'var(--state-available)',
                bg: 'rgba(16,185,129,0.1)',
                glow: 'rgba(16,185,129,0.3)'
              },
              {
                icon: <Receipt size={24} />,
                label: 'Total Bookings',
                value: totalBookings,
                color: 'var(--accent-primary)',
                bg: 'rgba(59,130,246,0.1)',
                glow: 'rgba(59,130,246,0.3)'
              },
              {
                icon: <Activity size={24} />,
                label: 'Active Now',
                value: activeBookingsCount,
                color: 'var(--state-ev)',
                bg: 'rgba(6,182,212,0.1)',
                glow: 'rgba(6,182,212,0.3)'
              },
              {
                icon: <MapPin size={24} />,
                label: 'Listed Slots',
                value: slotsCount,
                color: 'var(--accent-secondary)',
                bg: 'rgba(139,92,246,0.1)',
                glow: 'rgba(139,92,246,0.3)'
              },
            ].map(card => (
              <div key={card.label} className="glass-panel" style={{
                padding: '24px',
                display: 'flex', gap: '16px', alignItems: 'center',
                border: `1px solid ${card.bg}`,
                transition: 'var(--transition-smooth)'
              }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = `0 0 20px ${card.glow}`}
                onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-premium)'}
              >
                <div style={{ padding: '12px', background: card.bg, color: card.color, borderRadius: '12px', flexShrink: 0 }}>
                  {card.icon}
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{card.label}</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-family-title)' }}>
                    {card.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* My Parking Slots Table */}
        {!ownerLoading && (
          <div className="glass-panel" style={{ padding: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={20} color="var(--accent-primary)" /> My Parking Portfolio
              </h3>
              <button
                onClick={() => setShowAddLocation(true)}
                className="btn btn-secondary"
                style={{ padding: '8px 16px', fontSize: '0.85rem', gap: '6px' }}
              >
                <Plus size={15} /> Add Slot
              </button>
            </div>

            {ownerSlots.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '50px',
                color: 'var(--text-muted)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px'
              }}>
                <MapPin size={40} color="var(--text-muted)" style={{ opacity: 0.4 }} />
                <p>You have no parking spaces listed yet.</p>
                <button onClick={() => setShowAddLocation(true)} className="btn btn-primary" style={{ padding: '10px 20px', fontSize: '0.9rem' }}>
                  <Plus size={16} /> List Your First Space
                </button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                      <th style={{ padding: '12px' }}>Slot Name</th>
                      <th style={{ padding: '12px' }}>Area / Floor</th>
                      <th style={{ padding: '12px' }}>Type</th>
                      <th style={{ padding: '12px' }}>Price ×</th>
                      <th style={{ padding: '12px' }}>Location / Navigate</th>
                      <th style={{ padding: '12px' }}>Status</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ownerSlots.map(slot => {
                      const mapsUrl = buildMapsUrl(slot.address, slot.lat, slot.lng);
                      return (
                        <tr key={slot.id} style={{ borderBottom: '1px solid var(--border-glass)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '14px 12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Slot {slot.name}</td>
                          <td style={{ padding: '14px 12px', color: 'var(--text-primary)' }}>{slot.parking_area_name || `Floor ${slot.floor}`}</td>
                          <td style={{ padding: '14px 12px' }}>
                            <span className={`badge badge-${slot.type === 'ev' ? 'ev' : 'available'}`} style={{ textTransform: 'uppercase', fontSize: '0.7rem' }}>
                              {slot.type}
                            </span>
                          </td>
                          <td style={{ padding: '14px 12px', color: 'var(--text-primary)' }}>×{slot.price_multiplier}</td>
                          <td style={{ padding: '14px 12px' }}>
                            {mapsUrl ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-btn" style={{ fontSize: '0.75rem', padding: '5px 10px' }}>
                                  <Navigation size={11} /> Navigate
                                </a>
                                {slot.address && (
                                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', maxWidth: '160px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {slot.address}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No address set</span>
                            )}
                          </td>
                          <td style={{ padding: '14px 12px' }}>
                            <span className={`badge badge-${slot.status}`}>{slot.status}</span>
                          </td>
                          <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                            <button
                              onClick={() => handleOwnerDeleteSlot(slot.id, slot.name)}
                              disabled={deletingSlotId === slot.id}
                              title="Remove this slot"
                              style={{
                                background: 'rgba(239,68,68,0.08)',
                                border: '1px solid rgba(239,68,68,0.2)',
                                color: 'var(--state-occupied)',
                                padding: '6px 10px', borderRadius: '6px',
                                display: 'flex', alignItems: 'center', gap: '5px',
                                cursor: 'pointer', fontSize: '0.8rem',
                                transition: 'var(--transition-smooth)'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                            >
                              <Trash2 size={13} /> {deletingSlotId === slot.id ? 'Removing...' : 'Remove'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Recent Bookings on My Slots */}
        {!ownerLoading && ownerBookings.length > 0 && (
          <div className="glass-panel" style={{ padding: '30px' }}>
            <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-family-title)', color: 'var(--text-primary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={20} color="var(--accent-secondary)" /> Recent Bookings on My Slots
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-glass)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '12px' }}>Slot</th>
                    <th style={{ padding: '12px' }}>Driver</th>
                    <th style={{ padding: '12px' }}>Period</th>
                    <th style={{ padding: '12px' }}>Revenue</th>
                    <th style={{ padding: '12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ownerBookings.slice(0, 15).map(b => (
                    <tr key={b.id} style={{ borderBottom: '1px solid var(--border-glass)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px 12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                        Slot {b.slot_name} <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.8rem' }}>/ {b.parking_area_name || `Fl.${b.floor}`}</span>
                      </td>
                      <td style={{ padding: '14px 12px', color: 'var(--text-secondary)' }}>
                        {b.user_name || 'Driver #' + b.user_id}
                      </td>
                      <td style={{ padding: '14px 12px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                        {formatDate(b.start_time)} → {formatDate(b.end_time)}
                      </td>
                      <td style={{ padding: '14px 12px', fontWeight: 700, color: 'var(--state-available)' }}>
                        +${Number(b.total_amount).toFixed(2)}
                      </td>
                      <td style={{ padding: '14px 12px' }}>
                        <span className={`badge badge-${b.status === 'active' ? 'ev' : (b.status === 'completed' ? 'available' : 'occupied')}`}>
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty state for bookings */}
        {!ownerLoading && ownerBookings.length === 0 && slotsCount > 0 && (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Clock size={36} style={{ marginBottom: '12px', opacity: 0.4 }} />
            <p>No bookings on your spaces yet. Share your listing to attract drivers!</p>
          </div>
        )}

      </div>
    );
  }

  return null;
}

