// src/components/BookingTicket.jsx
import { useState } from 'react';
import { X, Download, CheckCircle, Zap } from 'lucide-react';
import { QRCodeSVG } from '../utils/qrcode.js';

export default function BookingTicket({ booking, onClose }) {
  const [downloading, setDownloading] = useState(false);

  const qrSvg = QRCodeSVG({ token: booking.qr_code_token || 'SPOTFLOW', size: 120 });

  function fmtDate(d) {
    return new Date(d).toLocaleString('en-US', {
      month:'short', day:'numeric', year:'numeric',
      hour:'2-digit', minute:'2-digit',
    });
  }

  function downloadTicket() {
    setDownloading(true);
    const ticketEl = document.getElementById('sf-ticket');
    if (!ticketEl) return;
    const svg = ticketEl.outerHTML;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `spotflow-ticket-${booking.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloading(false);
  }

  // Build SVG ticket
  const W = 380, H = 260;
  const ticketSVG = `
    <svg id="sf-ticket" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
      <defs>
        <linearGradient id="tg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stop-color="#0d1f35"/>
          <stop offset="100%" stop-color="#1a3050"/>
        </linearGradient>
        <clipPath id="tc"><rect width="${W}" height="${H}" rx="16"/></clipPath>
      </defs>
      <!-- Background -->
      <rect width="${W}" height="${H}" rx="16" fill="url(#tg)" clip-path="url(#tc)"/>
      <!-- Decorative arc -->
      <circle cx="${W}" cy="0" r="180" fill="rgba(0,212,255,0.06)"/>
      <circle cx="${W}" cy="0" r="120" fill="rgba(0,212,255,0.04)"/>
      <!-- Border -->
      <rect width="${W}" height="${H}" rx="16" fill="none" stroke="rgba(0,212,255,0.3)" stroke-width="1.5"/>
      <!-- Perforation line -->
      <line x1="${W-150}" y1="0" x2="${W-150}" y2="${H}" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="6 4"/>
      <!-- Header -->
      <text x="24" y="36" font-family="'Space Mono',monospace" font-size="14" font-weight="700" fill="#00d4ff" letter-spacing="2">SPOTFLOW</text>
      <text x="24" y="54" font-family="'Space Mono',monospace" font-size="8" fill="rgba(255,255,255,0.4)" letter-spacing="1">SMART PARKING RECEIPT</text>
      <!-- Divider -->
      <line x1="24" y1="66" x2="${W-24}" y2="66" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
      <!-- Slot -->
      <text x="24" y="90" font-family="'Space Mono',monospace" font-size="10" fill="rgba(255,255,255,0.4)">SLOT</text>
      <text x="24" y="108" font-family="'Space Mono',monospace" font-size="26" font-weight="700" fill="#ffffff">${booking.slot_name}</text>
      <text x="24" y="124" font-family="'Space Mono',monospace" font-size="9" fill="rgba(255,255,255,0.35)">FLOOR ${booking.floor} · ${(booking.slot_type||'standard').toUpperCase()}</text>
      <!-- Times -->
      <text x="24" y="148" font-family="'Space Mono',monospace" font-size="8" fill="rgba(255,255,255,0.35)">CHECK-IN</text>
      <text x="24" y="163" font-family="'Space Mono',monospace" font-size="10" fill="rgba(255,255,255,0.8)">${fmtDate(booking.start_time)}</text>
      <text x="24" y="178" font-family="'Space Mono',monospace" font-size="8" fill="rgba(255,255,255,0.35)">CHECK-OUT</text>
      <text x="24" y="193" font-family="'Space Mono',monospace" font-size="10" fill="rgba(255,255,255,0.8)">${fmtDate(booking.end_time)}</text>
      <!-- Amount -->
      <text x="24" y="225" font-family="'Space Mono',monospace" font-size="9" fill="rgba(255,255,255,0.35)">TOTAL CHARGED</text>
      <text x="24" y="245" font-family="'Space Mono',monospace" font-size="22" font-weight="700" fill="#10b981">$${parseFloat(booking.total_amount).toFixed(2)}</text>
      <!-- QR zone -->
      <rect x="${W-146}" y="12" width="124" height="124" rx="10" fill="white"/>
      <image x="${W-143}" y="15" width="118" height="118" href="data:image/svg+xml,${encodeURIComponent(qrSvg)}"/>
      <!-- Token -->
      <text x="${W-84}" y="148" font-family="'Space Mono',monospace" font-size="7" fill="rgba(255,255,255,0.3)" text-anchor="middle">#${booking.qr_code_token?.slice(0,12)}...</text>
      <!-- Booking ID -->
      <text x="${W-84}" y="220" font-family="'Space Mono',monospace" font-size="8" fill="rgba(255,255,255,0.3)" text-anchor="middle">BOOKING</text>
      <text x="${W-84}" y="234" font-family="'Space Mono',monospace" font-size="11" font-weight="700" fill="rgba(255,255,255,0.6)" text-anchor="middle">#${String(booking.id).padStart(6,'0')}</text>
    </svg>
  `;

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:1000,
      background:'rgba(8,12,20,0.9)', backdropFilter:'blur(8px)',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:'20px',
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="animate-fade" style={{ maxWidth: 520, width:'100%' }}>
        {/* Success header */}
        <div style={{ textAlign:'center', marginBottom:24 }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom:12 }}>
            <div style={{
              width:56, height:56, borderRadius:'50%',
              background:'rgba(16,185,129,0.15)',
              border:'2px solid var(--emerald)',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              <CheckCircle size={28} color="var(--emerald)" />
            </div>
          </div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--text)' }}>
            Booking Confirmed!
          </div>
          <div style={{ fontSize:14, color:'var(--text2)', marginTop:4 }}>
            Your parking slot is reserved. Show this ticket at entry.
          </div>
        </div>

        {/* Ticket */}
        <div
          dangerouslySetInnerHTML={{ __html: ticketSVG }}
          style={{ borderRadius:16, overflow:'hidden', boxShadow:'0 24px 80px rgba(0,0,0,0.6)', width:'100%' }}
        />

        {/* Actions */}
        <div style={{ display:'flex', gap:12, marginTop:20 }}>
          <button className="btn btn-ghost" style={{ flex:1, justifyContent:'center' }} onClick={onClose}>
            <X size={16} /> Close
          </button>
          <button className="btn btn-primary" style={{ flex:1, justifyContent:'center' }} onClick={downloadTicket}>
            <Download size={16} /> Download Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
