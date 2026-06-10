// src/components/Sidebar.jsx
import { Car, LayoutDashboard, CalendarCheck, Settings, LogOut, Star, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV = [
  { id: 'lots',     icon: LayoutDashboard, label: 'Parking Lots' },
  { id: 'bookings', icon: CalendarCheck,   label: 'My Bookings'  },
];
const ADMIN_NAV = [
  { id: 'admin', icon: ShieldCheck, label: 'Admin Console' },
];

export default function Sidebar({ page, onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <aside style={{
      background: 'linear-gradient(180deg, #0e1420 0%, #080c14 100%)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '0',
      height: '100vh',
      overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, var(--cyan), var(--cyan2))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18,
          }}>🚗</div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, color: 'var(--text)', letterSpacing: '0.05em' }}>SpotFlow</div>
            <div style={{ fontSize: 10, color: 'var(--cyan)', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em' }}>SMART PARKING</div>
          </div>
        </div>
      </div>

      {/* User pill */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(139,92,246,0.2))',
            border: '1px solid rgba(0,212,255,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, color: 'var(--cyan)',
          }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
              <Star size={10} fill="#f59e0b" color="#f59e0b" />
              <span style={{ fontSize: 11, color: 'var(--amber)', fontFamily: 'var(--font-mono)' }}>
                {user?.loyalty_points || 0} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV.map(item => (
          <NavItem key={item.id} item={item} active={page === item.id} onClick={() => onNavigate(item.id)} />
        ))}
        {user?.role === 'admin' && (
          <>
            <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />
            {ADMIN_NAV.map(item => (
              <NavItem key={item.id} item={item} active={page === item.id} onClick={() => onNavigate(item.id)} />
            ))}
          </>
        )}
      </nav>

      {/* Footer */}
      <div style={{ padding: '14px', borderTop: '1px solid var(--border)' }}>
        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px' }} onClick={logout}>
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

function NavItem({ item, active, onClick }) {
  const { icon: Icon, label } = item;
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 10,
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'var(--font-body)',
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        color: active ? 'var(--cyan)' : 'var(--text2)',
        background: active ? 'rgba(0,212,255,0.1)' : 'transparent',
        transition: 'all 0.15s',
      }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.color = 'var(--text)'; }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = active ? 'var(--cyan)' : 'var(--text2)'; }}
    >
      <Icon size={17} />
      {label}
      {active && <div style={{ marginLeft: 'auto', width: 5, height: 5, borderRadius: '50%', background: 'var(--cyan)' }} />}
    </button>
  );
}
