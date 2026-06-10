import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ParkingMap from './components/ParkingMap';
import CheckoutModal from './components/CheckoutModal';
import ReceiptModal from './components/ReceiptModal';
import Toast from './components/Toast';
import AiAssistant from './components/AiAssistant';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

function SmartParkingApp() {
  const { user, token, API_BASE } = useAuth();
  
  // Navigation
  const [activePage, setActivePage] = useState('landing'); // 'landing', 'auth', 'dashboard'
  
  // Slots State
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState(null);

  // Driver Alert Notifications state
  const [notifications, setNotifications] = useState([]);

  // Toast System state
  const [toast, setToast] = useState(null);

  // Booking details
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showReceipt, setShowReceipt] = useState(null);

  // Dashboard Sync Trigger
  const [dashboardRefreshTrigger, setDashboardRefreshTrigger] = useState(0);

  // Helper trigger to show custom toast
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Fetch all slots
  const fetchSlots = async () => {
    try {
      const response = await fetch(`${API_BASE}/slots`);
      if (response.ok) {
        const data = await response.json();
        setSlots(data);
      } else {
        setSlotsError('Failed to sync parking slots.');
      }
    } catch (err) {
      setSlotsError('Connection to server offline.');
    } finally {
      setSlotsLoading(false);
    }
  };

  // Fetch driver notifications
  const fetchNotifications = async () => {
    if (!user || user.role !== 'user') return;
    try {
      const response = await fetch(`${API_BASE}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handleNotificationRead = async (notificationId) => {
    try {
      const response = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchNotifications(); // reload alerts list
        showToast('Notification marked as read', 'success');
      }
    } catch (error) {
      console.error('Read notification error:', error);
    }
  };

  const handleClearNotifications = async () => {
    try {
      const response = await fetch(`${API_BASE}/notifications/clear`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications([]);
        showToast('Notifications inbox cleared', 'success');
      }
    } catch (error) {
      console.error('Clear notifications error:', error);
    }
  };

  useEffect(() => {
    fetchSlots();
    // Poll slots every 10 seconds for real-time sensor updates!
    const slotsInterval = setInterval(fetchSlots, 10000);

    return () => clearInterval(slotsInterval);
  }, []);

  // Poll driver notifications separately
  useEffect(() => {
    if (user && user.role === 'user') {
      fetchNotifications();
      const alertsInterval = setInterval(fetchNotifications, 8000);
      return () => clearInterval(alertsInterval);
    } else {
      setNotifications([]);
    }
  }, [user, token]);

  const handleSelectSlot = (slot) => {
    if (!user) {
      showToast('Please sign in to book your parking slot!', 'info');
      setActivePage('auth');
      return;
    }
    
    if (user.role === 'admin') {
      showToast('Administrators manage slot statuses directly from their dashboard panel!', 'error');
      return;
    }

    if (user.role === 'owner') {
      showToast('Spot owners manage listings from the Owner Portal dashboard.', 'info');
      setActivePage('dashboard');
      return;
    }

    setSelectedSlot(slot);
    setShowCheckout(true);
  };

  const handleBookingSuccess = (bookingDetails) => {
    setShowCheckout(false);
    setSelectedSlot(null);
    fetchSlots(); // Reload slot map states immediately
    fetchNotifications(); // Reload alerts
    
    // Increment dashboard refresh
    setDashboardRefreshTrigger(prev => prev + 1);
    
    showToast('Payment successful! Space reserved.', 'success');
    
    // Display receipt
    setShowReceipt(bookingDetails);
  };

  return (
    <div className="app-container">
      {/* Dynamic Navbar */}
      <Navbar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        notifications={notifications}
        onNotificationRead={handleNotificationRead}
        onClearNotifications={handleClearNotifications}
      />

      <main className="main-content">
        {activePage === 'landing' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '60px' }}>
            <LandingPage 
              user={user}
              onStartBooking={() => {
                const mapEl = document.getElementById('interactive-map-section');
                if (mapEl) {
                  mapEl.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              onAuthClick={() => setActivePage('auth')}
            />

            {/* Interactive Slot Map Anchor */}
            <div id="interactive-map-section" className="animate-slide" style={{ scrollMarginTop: '100px' }}>
              {slotsLoading && slots.length === 0 && (
                <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Syncing live garage sensor matrix...
                </div>
              )}
              {slotsError && (
                <div className="glass-panel" style={{ padding: '40px', color: 'var(--state-occupied)', textAlign: 'center' }}>
                  ⚠️ {slotsError}
                </div>
              )}
              {!slotsLoading && !slotsError && (
                <ParkingMap 
                  slots={slots} 
                  onSelectSlot={handleSelectSlot}
                  selectedSlot={selectedSlot}
                />
              )}
            </div>
          </div>
        )}

        {activePage === 'auth' && (
          <AuthPage 
            onAuthSuccess={() => {
              showToast('Logged in successfully!', 'success');
              setActivePage((user?.role === 'admin' || user?.role === 'owner') ? 'dashboard' : 'landing');
            }} 
          />
        )}

        {activePage === 'dashboard' && (
          <DashboardPage 
            onViewReceipt={(booking) => setShowReceipt(booking)} 
            refreshTrigger={dashboardRefreshTrigger}
            notifications={notifications}
            onNotificationRead={handleNotificationRead}
            onClearNotifications={handleClearNotifications}
          />
        )}
      </main>

      {/* --- FLOATING MODALS & WIDGETS --- */}
      {showCheckout && selectedSlot && (
        <CheckoutModal 
          slot={selectedSlot}
          onClose={() => { setShowCheckout(false); setSelectedSlot(null); }}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {showReceipt && (
        <ReceiptModal 
          booking={showReceipt}
          onClose={() => setShowReceipt(null)}
        />
      )}

      {/* Floating AI chat assistant support bubble */}
      <AiAssistant />

      {/* Floating sliding toast alert card */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      {/* Footer */}
      <footer style={{
        padding: '40px 20px',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.8rem',
        borderTop: '1px solid var(--border-glass)',
        marginTop: '80px'
      }}>
        © 2026 Smart Parking System Technologies Inc. All rights reserved. Smart Parking reservation platform.
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SmartParkingApp />
    </AuthProvider>
  );
}
