// src/App.jsx
import { useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import AuthPage    from './pages/AuthPage';
import LotsPage    from './pages/LotsPage';
import BookingsPage from './pages/BookingsPage';
import AdminPage   from './pages/AdminPage';
import Sidebar     from './components/Sidebar';
import './styles/global.css';

function AppInner() {
  const { user, loading } = useAuth();
  const [page, setPage]   = useState('lots');

  if (loading) {
    return (
      <div style={{ height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:36, marginBottom:16 }}>🚗</div>
          <div className="spinner" style={{ width:32, height:32, margin:'0 auto' }} />
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  const pages = {
    lots:     <LotsPage />,
    bookings: <BookingsPage />,
    admin:    <AdminPage />,
  };

  return (
    <div className="app-layout">
      <Sidebar page={page} onNavigate={setPage} />
      <main style={{ overflowY:'auto', background:'var(--bg)' }}>
        {pages[page] || pages.lots}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
