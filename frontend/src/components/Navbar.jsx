import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, User, Car, Award, Shield, Bell, Check, Sun, Moon } from 'lucide-react';

export default function Navbar({ activePage, setActivePage, notifications = [], onNotificationRead, onClearNotifications }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showDropdown, setShowDropdown] = useState(false);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <nav className="glass-panel" style={{
      position: 'fixed',
      top: '20px',
      left: '20px',
      right: '20px',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 32px',
      borderRadius: 'var(--radius-md)'
    }}>
      {/* Brand logo */}
      <div
        onClick={() => setActivePage('landing')}
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
      >
        <div style={{
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          padding: '8px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 10px rgba(59, 130, 246, 0.4)'
        }}>
          <Car size={20} color="white" />
        </div>
        <span style={{
          fontFamily: 'var(--font-family-title)',
          fontSize: '1.3rem',
          fontWeight: 800,
          color: 'var(--text-primary)'
        }}>
          Smart <span style={{ color: 'var(--accent-primary)' }}>Parking System</span>
        </span>
      </div>

      {/* Navigation tabs + controls */}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <button
          onClick={() => setActivePage('landing')}
          style={{
            color: activePage === 'landing' ? 'var(--text-primary)' : 'var(--text-secondary)',
            fontWeight: activePage === 'landing' ? '600' : '400',
            borderBottom: activePage === 'landing' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            padding: '6px 4px',
            fontSize: '0.95rem',
            transition: 'var(--transition-smooth)'
          }}
        >
          Explore
        </button>

        {user && (
          <button
            onClick={() => setActivePage('dashboard')}
            style={{
              color: activePage === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: activePage === 'dashboard' ? '600' : '400',
              borderBottom: activePage === 'dashboard' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              padding: '6px 4px',
              fontSize: '0.95rem',
              transition: 'var(--transition-smooth)'
            }}
          >
            Dashboard
          </button>
        )}

        {/* ── Light / Dark Toggle ── */}
        <button
          id="theme-toggle-btn"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {!user ? (
          <button
            onClick={() => setActivePage('auth')}
            className="btn btn-primary"
            style={{ padding: '8px 20px', fontSize: '0.9rem' }}
          >
            Sign In
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', position: 'relative' }}>

            {/* Loyalty points badge */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              padding: '6px 12px',
              borderRadius: '20px',
              color: 'var(--state-reserved)'
            }}>
              <Award size={16} />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.loyalty_points} Points</span>
            </div>

            {/* Notification Bell */}
            {user.role === 'user' && (
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className={unreadCount > 0 ? 'notification-bell-pulse' : ''}
                  style={{
                    background: showDropdown ? 'var(--form-bg-focus)' : 'var(--form-bg)',
                    border: '1px solid var(--border-glass)',
                    padding: '8px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: unreadCount > 0 ? 'var(--state-reserved)' : 'var(--text-primary)',
                    transition: 'var(--transition-smooth)'
                  }}
                >
                  <Bell size={16} />
                </button>

                {unreadCount > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    background: 'var(--state-occupied)',
                    color: 'white',
                    fontSize: '0.65rem',
                    fontWeight: 'bold',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 6px var(--state-occupied)'
                  }}>
                    {unreadCount}
                  </div>
                )}

                {showDropdown && (
                  <div className="glass-panel animate-slide" style={{
                    position: 'absolute',
                    top: '50px',
                    right: 0,
                    width: '320px',
                    background: 'var(--bg-glass-heavy)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-glass-glow)',
                    zIndex: 2000
                  }}>
                    <div style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--border-glass)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                        Alert Notification Inbox
                      </span>
                      {notifications.length > 0 && (
                        <button
                          onClick={() => { onClearNotifications(); setShowDropdown(false); }}
                          style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: '24px', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                          No alerts logged. Inbox clean!
                        </div>
                      ) : (
                        notifications.map(n => (
                          <div key={n.id} style={{
                            padding: '12px 16px',
                            borderBottom: '1px solid var(--border-glass)',
                            background: n.is_read ? 'transparent' : 'rgba(59, 130, 246, 0.05)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px'
                          }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>{n.message}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {!n.is_read && (
                                <button
                                  onClick={() => onNotificationRead(n.id)}
                                  style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: 'var(--state-available)' }}
                                >
                                  <Check size={12} /> Read
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Profile */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: user.role === 'admin' ? 'rgba(139, 92, 246, 0.2)' : (user.role === 'owner' ? 'rgba(139, 92, 246, 0.15)' : 'var(--form-bg)'),
                border: user.role === 'admin' ? '1px solid var(--accent-secondary)' : (user.role === 'owner' ? '1px solid var(--accent-secondary)' : '1px solid var(--border-glass)'),
                padding: '6px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: user.role === 'admin' || user.role === 'owner' ? 'var(--accent-secondary)' : 'var(--text-primary)'
              }}>
                {user.role === 'admin' ? <Shield size={16} /> : <User size={16} />}
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name.split(' ')[0]}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  {user.role === 'admin' ? 'Administrator' : (user.role === 'owner' ? 'Spot Owner' : 'Driver')}
                </div>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={() => { logout(); setActivePage('landing'); }}
              style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.15)',
                color: 'var(--state-occupied)',
                padding: '8px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'var(--transition-smooth)'
              }}
              title="Sign Out"
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)'}
            >
              <LogOut size={16} />
            </button>

          </div>
        )}
      </div>
    </nav>
  );
}
