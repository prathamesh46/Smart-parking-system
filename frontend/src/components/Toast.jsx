import React, { useEffect } from 'react';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000); // Auto close after 4s
    return () => clearTimeout(timer);
  }, [onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle size={20} color="var(--state-available)" />;
      case 'error': return <AlertTriangle size={20} color="var(--state-occupied)" />;
      default: return <Info size={20} color="var(--accent-primary)" />;
    }
  };

  return (
    <div className="toast-alert-banner">
      {getIcon()}
      <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{message}</span>
      <button 
        onClick={onClose} 
        style={{
          marginLeft: '12px',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.05)'
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
