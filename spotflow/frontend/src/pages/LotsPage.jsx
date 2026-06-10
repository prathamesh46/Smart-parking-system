// src/pages/LotsPage.jsx
import { useState } from 'react';
import { MapPin, Info } from 'lucide-react';
import ParkingLot from '../components/ParkingLot';
import SlotModal  from '../components/SlotModal';
import CheckoutModal from '../components/CheckoutModal';
import BookingTicket from '../components/BookingTicket';

export default function LotsPage() {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingParams, setBookingParams] = useState(null); // { startTime, endTime, price }
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  function handleSlotSelect(slot) {
    setSelectedSlot(slot);
  }

  function handleProceed(params) {
    setBookingParams(params);
  }

  function handleSuccess(booking) {
    setSelectedSlot(null);
    setBookingParams(null);
    setConfirmedBooking(booking);
  }

  return (
    <div style={{ padding:'28px 32px', height:'100%', overflowY:'auto' }}>
      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
          <MapPin size={20} color="var(--cyan)" />
          <h1 style={{ fontFamily:'var(--font-mono)', fontSize:20, fontWeight:700, color:'var(--text)' }}>
            Parking Lots
          </h1>
        </div>
        <p style={{ color:'var(--text2)', fontSize:14 }}>
          Select an available slot to book. Prices adjust dynamically based on occupancy and time.
        </p>
      </div>

      {/* Info bar */}
      <div style={{
        display:'flex', alignItems:'center', gap:10,
        padding:'10px 16px', marginBottom:24,
        background:'rgba(0,212,255,0.06)', border:'1px solid rgba(0,212,255,0.15)',
        borderRadius:10, fontSize:13, color:'var(--cyan)',
      }}>
        <Info size={14} />
        Click any <strong>emerald green</strong> slot to book it. Slots refresh every 15 seconds.
      </div>

      <div className="glass" style={{ padding:24 }}>
        <ParkingLot onSelectSlot={handleSlotSelect} />
      </div>

      {/* Modals */}
      {selectedSlot && !bookingParams && (
        <SlotModal
          slot={selectedSlot}
          onProceed={handleProceed}
          onClose={() => setSelectedSlot(null)}
        />
      )}

      {selectedSlot && bookingParams && (
        <CheckoutModal
          slot={selectedSlot}
          startTime={bookingParams.startTime}
          endTime={bookingParams.endTime}
          price={bookingParams.price}
          onSuccess={handleSuccess}
          onClose={() => { setSelectedSlot(null); setBookingParams(null); }}
        />
      )}

      {confirmedBooking && (
        <BookingTicket
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
        />
      )}
    </div>
  );
}
