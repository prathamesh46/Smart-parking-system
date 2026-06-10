import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, Calendar, Clock, CreditCard, ChevronRight, Zap, Info, Ticket } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CheckoutModal({ slot, onClose, onBookingSuccess }) {
  const { token, API_BASE, updateLoyaltyPoints } = useAuth();
  
  // Date and Time inputs (Default: starts in 1 hour, ends in 3 hours)
  const getFutureTime = (offsetHours) => {
    const d = new Date();
    d.setMinutes(0); // align to hour
    d.setHours(d.getHours() + offsetHours);
    const tzoffset = d.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(d - tzoffset)).toISOString().slice(0, 16);
    return localISOTime;
  };

  const [startTime, setStartTime] = useState(getFutureTime(1));
  const [endTime, setEndTime] = useState(getFutureTime(3));
  
  // Pricing Estimations
  const [pricing, setPricing] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [estError, setEstError] = useState(null);

  // Promo Coupon Engine
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0); // dollar discount value

  // Credit Card Form
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  // Fetch price estimate when slot or times change
  useEffect(() => {
    const fetchEstimate = async () => {
      if (!slot || !startTime || !endTime) return;
      
      const start = new Date(startTime);
      const end = new Date(endTime);
      if (start >= end) {
        setPricing(null);
        setEstError('End time must be after start time');
        return;
      }

      setEstimating(true);
      setEstError(null);

      try {
        const response = await fetch(
          `${API_BASE}/bookings/estimate?slotId=${slot.id}&startTime=${startTime}&endTime=${endTime}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );
        if (response.ok) {
          const data = await response.json();
          setPricing(data);
          // Recalculate coupon if already applied
          if (couponApplied) {
            setCouponDiscount(parseFloat((data.totalAmount * 0.2).toFixed(2)));
          }
        } else {
          const errData = await response.json();
          setEstError(errData.error || 'Failed to estimate booking costs');
        }
      } catch (err) {
        setEstError('Connection error estimating price');
      } finally {
        setEstimating(false);
      }
    };

    fetchEstimate();
  }, [slot, startTime, endTime, token]);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    setCouponError(null);
    
    if (couponCode.trim().toUpperCase() === 'SMARTPARKING20') {
      setCouponApplied(true);
      if (pricing) {
        setCouponDiscount(parseFloat((pricing.totalAmount * 0.2).toFixed(2)));
      }
    } else {
      setCouponError('Invalid coupon code. Try SMARTPARKING20');
      setCouponApplied(false);
      setCouponDiscount(0);
    }
  };

  const handleCardNumberChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    const matches = value.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(' '));
    } else {
      setCardNumber(value);
    }
  };

  const handleExpiryChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.slice(0, 4);
    if (value.length > 2) {
      setCardExpiry(`${value.slice(0, 2)}/${value.slice(2)}`);
    } else {
      setCardExpiry(value);
    }
  };

  const handleCvvChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 3) {
      setCardCvv(value);
    }
  };

  const getFinalAmount = () => {
    if (!pricing) return 0;
    return parseFloat((pricing.totalAmount - couponDiscount).toFixed(2));
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!pricing) return;
    
    if (cardNumber.replace(/\s/g, '').length !== 16) {
      setPayError('Please enter a valid 16-digit credit card number.');
      return;
    }
    if (cardExpiry.length !== 5) {
      setPayError('Please enter a valid expiration date (MM/YY).');
      return;
    }
    if (cardCvv.length !== 3) {
      setPayError('Please enter a 3-digit CVV safety code.');
      return;
    }
    if (!cardName.trim()) {
      setPayError('Please enter the cardholder name.');
      return;
    }

    setPaying(true);
    setPayError(null);

    const finalAmount = getFinalAmount();

    try {
      const response = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          slotId: slot.id,
          startTime,
          endTime,
          cardLast4: cardNumber.slice(-4),
          paymentMethod: 'card'
        })
      });

      const data = await response.json();
      if (response.ok) {
        // Enforce reflecting customized coupon totals on response booking
        const finalizedBooking = {
          ...data.booking,
          total_amount: finalAmount // reflect coupon discount
        };
        
        // Update user loyalty points
        updateLoyaltyPoints(data.loyalty_points);
        
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });

        onBookingSuccess(finalizedBooking);
      } else {
        setPayError(data.error || 'Payment and reservation failed.');
      }
    } catch (err) {
      setPayError('Server unreachable. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(5, 7, 12, 0.85)',
      backdropFilter: 'blur(8px)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      overflowY: 'auto'
    }}>
      <div className="glass-panel animate-slide" style={{
        maxWidth: '850px',
        width: '100%',
        display: 'grid',
        gridTemplateColumns: '1fr',
        gridTemplateRows: 'auto',
        overflow: 'hidden',
        border: '1px solid var(--border-glass-glow)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
          position: 'relative'
        }}>
          {/* LEFT PANEL: Booking details & Estimates */}
          <div style={{ padding: '32px', borderRight: '1px solid var(--border-glass)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <div>
                <span className="badge badge-ev" style={{ marginBottom: '8px' }}>Slot {slot.name}</span>
                <h3 style={{ fontSize: '1.5rem', fontFamily: 'var(--font-family-title)' }}>Confirm Booking</h3>
              </div>
              <button 
                onClick={onClose} 
                style={{ color: 'var(--text-secondary)', padding: '6px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Time Settings */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} /> Start Time
                </label>
                <input 
                  type="datetime-local" 
                  className="form-control" 
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} /> End Time
                </label>
                <input 
                  type="datetime-local" 
                  className="form-control" 
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            {/* Coupon Promo Field */}
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Ticket size={14} /> Promo Discount Code
              </label>
              <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Try SMARTPARKING20"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  style={{ textTransform: 'uppercase' }}
                />
                <button type="submit" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                  Apply
                </button>
              </form>
              {couponApplied && (
                <div style={{ color: 'var(--state-available)', fontSize: '0.75rem', marginTop: '6px', textAlign: 'left' }}>
                  ✔ SMARTPARKING20 coupon code successfully applied! 20% discount computed.
                </div>
              )}
              {couponError && (
                <div style={{ color: 'var(--state-occupied)', fontSize: '0.75rem', marginTop: '6px', textAlign: 'left' }}>
                  ⚠️ {couponError}
                </div>
              )}
            </div>

            {/* Price Calculations Output */}
            <div style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px dashed var(--border-glass)',
              borderRadius: 'var(--radius-sm)',
              padding: '16px',
              fontSize: '0.9rem',
              color: 'var(--text-secondary)'
            }}>
              {estimating && <div style={{ textAlign: 'center', padding: '10px' }}>Calculating optimal rates...</div>}
              {estError && <div style={{ color: 'var(--state-occupied)', fontSize: '0.85rem' }}>⚠️ {estError}</div>}
              
              {pricing && !estimating && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Slot Type: <strong style={{ textTransform: 'capitalize', color: 'white' }}>{slot.type}</strong></span>
                    <span>x{slot.price_multiplier} multiplier</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Duration:</span>
                    <span style={{ color: 'white' }}>{pricing.durationHours} Hours</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Hourly Rate:</span>
                    <span style={{ color: 'white' }}>${pricing.hourlyRate}/hr</span>
                  </div>

                  {/* Surge Indicators */}
                  {(pricing.surges.occupancy || pricing.surges.temporal) && (
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                      padding: '8px 0',
                      borderTop: '1px solid rgba(255,255,255,0.05)',
                      borderBottom: '1px solid rgba(255,255,255,0.05)'
                    }}>
                      {pricing.surges.occupancy && (
                        <span style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--state-occupied)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                          🔥 {pricing.surges.occupancy}
                        </span>
                      )}
                      {pricing.surges.temporal && (
                        <span style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--state-reserved)', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                          ⚡ {pricing.surges.temporal}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Coupon deduction entry */}
                  {couponApplied && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--state-available)', fontSize: '0.85rem' }}>
                      <span>SMARTPARKING20 Discount (20%):</span>
                      <span>-${couponDiscount}</span>
                    </div>
                  )}

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '8px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-glass)',
                    fontSize: '1.2rem',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>
                    <span>Total Amount:</span>
                    <div>
                      {couponApplied && (
                        <span style={{ textDecoration: 'line-through', fontSize: '0.95rem', color: 'var(--text-muted)', marginRight: '8px' }}>
                          ${pricing.totalAmount}
                        </span>
                      )}
                      <span style={{ color: 'var(--accent-primary)' }}>${getFinalAmount()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Interactive credit card form */}
          <div style={{ padding: '32px', background: 'rgba(255,255,255,0.01)', display: 'flex', flexDirection: 'column', justify: 'center' }}>
            <h4 style={{ fontSize: '1.1rem', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={18} /> Mock Checkout
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '10px' }}>
              Demonstration: enter any mock details below to test booking.
            </p>

            {/* Virtual 3D Flipping Card */}
            <div className="card-scene">
              <div className={`credit-card ${isFlipped ? 'is-flipped' : ''}`}>
                {/* Front Side */}
                <div className="card-face card-face-front" style={{
                  background: 'linear-gradient(135deg, var(--accent-secondary), var(--accent-primary))'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontSize: '0.8rem', letterSpacing: '2px', fontWeight: 'bold' }}>SMART PARKING PLATINUM</div>
                    <Zap size={24} />
                  </div>
                  
                  <div style={{ fontSize: '1.25rem', fontFamily: 'monospace', letterSpacing: '3px', margin: '20px 0' }}>
                    {cardNumber || '•••• •••• •••• ••••'}
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Cardholder</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>{cardName || 'YOUR FULL NAME'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Expires</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{cardExpiry || 'MM/YY'}</div>
                    </div>
                  </div>
                </div>

                {/* Back Side */}
                <div className="card-face card-face-back">
                  <div className="card-black-stripe" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div className="card-signature-stripe">
                      <span>{cardCvv || '•••'}</span>
                    </div>
                    <span style={{ fontSize: '0.5rem', color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>
                      AUTHORIZED SIGNATURE • NOT VALID UNLESS SIGNED
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Input fields */}
            <form onSubmit={handleSubmitBooking} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Cardholder Name"
                  required
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  onFocus={() => setIsFlipped(false)}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Card Number (16 Digits)"
                  required
                  value={cardNumber}
                  onChange={handleCardNumberChange}
                  onFocus={() => setIsFlipped(false)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Expiry (MM/YY)"
                    required
                    value={cardExpiry}
                    onChange={handleExpiryChange}
                    onFocus={() => setIsFlipped(false)}
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="CVV"
                    required
                    value={cardCvv}
                    onChange={handleCvvChange}
                    onFocus={() => setIsFlipped(true)}
                    onBlur={() => setIsFlipped(false)}
                  />
                </div>
              </div>

              {payError && <div style={{ color: 'var(--state-occupied)', fontSize: '0.8rem', animation: 'shake 0.3s' }}>⚠️ {payError}</div>}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={paying || !pricing}
                style={{ width: '100%', marginTop: '8px' }}
              >
                {paying ? 'Authorizing Payment...' : `Complete Booking • $${getFinalAmount()}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
