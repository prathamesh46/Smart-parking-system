import db from '../db.js';

// Base pricing config
const BASE_HOURLY_RATE = 5.00;

/**
 * Calculates current price rate based on factors:
 * - Slot Type Multiplier
 * - Occupancy Surge (total occupied/reserved slots on the same floor)
 * - Temporal Surge (Weekend / Peak Hour premium)
 */
const calculateDynamicPrice = async (slotId, startTimeStr, endTimeStr) => {
  // 1. Get slot info
  const slots = await db.query('SELECT * FROM slots WHERE id = ?', [slotId]);
  if (slots.length === 0) throw new Error('Slot not found');
  const slot = slots[0];

  // Calculate duration in hours
  const start = new Date(startTimeStr);
  const end = new Date(endTimeStr);
  const durationMs = end - start;
  const durationHours = Math.max(0.5, durationMs / (1000 * 60 * 60)); // minimum 30 min billing

  // 2. Occupancy surge multiplier
  const totalSlotsResult = await db.query('SELECT COUNT(*) as total FROM slots WHERE floor = ?', [slot.floor]);
  const activeSlotsResult = await db.query(
    "SELECT COUNT(*) as active FROM slots WHERE floor = ? AND status IN ('occupied', 'reserved')", 
    [slot.floor]
  );
  
  const totalSlots = totalSlotsResult[0].total || 12;
  const activeSlots = activeSlotsResult[0].active || 0;
  const occupancyRate = activeSlots / totalSlots;
  
  let occupancySurge = 1.0;
  if (occupancyRate > 0.85) {
    occupancySurge = 1.4; // Heavy demand
  } else if (occupancyRate > 0.65) {
    occupancySurge = 1.2; // Moderate demand
  }

  // 3. Peak-hour and Weekend calculations
  let temporalSurge = 1.0;
  const bookingDay = start.getDay();
  const bookingHour = start.getHours();
  
  const isWeekend = (bookingDay === 0 || bookingDay === 6); // Sat or Sun
  const isPeakHour = (bookingHour >= 8 && bookingHour <= 10) || (bookingHour >= 17 && bookingHour <= 20); // 8-10 AM or 5-8 PM

  if (isWeekend) {
    temporalSurge += 0.25; // +25% on weekends
  }
  if (isPeakHour) {
    temporalSurge += 0.30; // +30% during rush hour
  }

  // Combine rates
  const hourlyRate = BASE_HOURLY_RATE * slot.price_multiplier * occupancySurge * temporalSurge;
  const totalAmount = hourlyRate * durationHours;

  return {
    hourlyRate: parseFloat(hourlyRate.toFixed(2)),
    durationHours: parseFloat(durationHours.toFixed(2)),
    totalAmount: parseFloat(totalAmount.toFixed(2)),
    surges: {
      occupancy: occupancySurge > 1.0 ? `${Math.round((occupancySurge - 1) * 100)}% Surge` : null,
      temporal: temporalSurge > 1.0 ? `${Math.round((temporalSurge - 1) * 100)}% Peak` : null
    }
  };
};

export const getPriceEstimate = async (req, res) => {
  const { slotId, startTime, endTime } = req.query;

  if (!slotId || !startTime || !endTime) {
    return res.status(400).json({ error: 'slotId, startTime, and endTime are required' });
  }

  try {
    const estimation = await calculateDynamicPrice(slotId, startTime, endTime);
    res.json(estimation);
  } catch (error) {
    console.error('Estimation error:', error);
    res.status(500).json({ error: error.message || 'Error estimating price' });
  }
};

export const createBooking = async (req, res) => {
  const { slotId, startTime, endTime, cardLast4, cardName, paymentMethod } = req.body;
  const userId = req.user.id;

  if (!slotId || !startTime || !endTime || !cardLast4) {
    return res.status(400).json({ error: 'Missing required booking parameters' });
  }

  try {
    // 1. Verify Slot is available for booking
    const slots = await db.query('SELECT * FROM slots WHERE id = ?', [slotId]);
    if (slots.length === 0) {
      return res.status(404).json({ error: 'Parking slot not found' });
    }
    const slot = slots[0];

    if (slot.status === 'maintenance') {
      return res.status(400).json({ error: 'This slot is currently under maintenance' });
    }

    // Check date range sanity
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (start >= end) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }
    if (start < new Date(Date.now() - 5 * 60 * 1000)) { // 5-minute buffer
      return res.status(400).json({ error: 'Start time cannot be in the past' });
    }

    // 2. Check overlap in existing bookings
    // For simplicity of the live map, we also enforce that if the slot is currently reserved/occupied,
    // we block the booking. In a full scheduler, we check database overlaps:
    const overlaps = await db.query(
      `SELECT * FROM bookings 
       WHERE slot_id = ? AND status = 'active'
       AND (
         (start_time BETWEEN ? AND ?) OR 
         (end_time BETWEEN ? AND ?) OR 
         (? BETWEEN start_time AND end_time)
       )`,
      [slotId, startTime, endTime, startTime, endTime, startTime]
    );

    if (overlaps.length > 0) {
      return res.status(400).json({ error: 'This slot is already booked for the selected time slot' });
    }

    // 3. Compute dynamic price
    const pricing = await calculateDynamicPrice(slotId, startTime, endTime);

    // 4. Generate unique QR Code token
    const qrCodeToken = `SF-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Date.now().toString().slice(-4)}`;

    // 5. Create Booking (Transaction starts)
    const bookingResult = await db.query(
      `INSERT INTO bookings (user_id, slot_id, start_time, end_time, total_amount, status, qr_code_token) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, slotId, startTime, endTime, pricing.totalAmount, 'active', qrCodeToken]
    );
    const bookingId = bookingResult.insertId;

    // 6. Create Payment Record
    await db.query(
      `INSERT INTO payments (booking_id, amount, status, payment_method, card_last4) 
       VALUES (?, ?, ?, ?, ?)`,
      [bookingId, pricing.totalAmount, 'paid', paymentMethod || 'card', cardLast4]
    );

    // 7. Update Slot status to reserved
    await db.query("UPDATE slots SET status = 'reserved' WHERE id = ?", [slotId]);

    // 8. Reward Loyalty Points (1 point per dollar spent)
    const earnedPoints = Math.floor(pricing.totalAmount);
    await db.query('UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?', [earnedPoints, userId]);

    // Retrieve full user record to send back updated loyalty points
    const userProfile = await db.query('SELECT loyalty_points FROM users WHERE id = ?', [userId]);

    res.status(201).json({
      message: 'Booking and payment successful! Space reserved.',
      booking: {
        id: bookingId,
        slot_name: slot.name,
        slot_type: slot.type,
        floor: slot.floor,
        start_time: startTime,
        end_time: endTime,
        total_amount: pricing.totalAmount,
        qr_code_token: qrCodeToken,
        status: 'active'
      },
      loyalty_points: userProfile[0].loyalty_points,
      earned_points: earnedPoints
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: error.message || 'Booking process failed' });
  }
};

export const cancelBooking = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const bookings = await db.query('SELECT * FROM bookings WHERE id = ?', [id]);
    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    const booking = bookings[0];

    // Enforce that standard users can only cancel their own bookings, admins can cancel any
    if (booking.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to cancel this booking' });
    }

    if (booking.status !== 'active') {
      return res.status(400).json({ error: 'Booking is already completed or cancelled' });
    }

    // Cancel booking
    await db.query("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [id]);

    // Refund payment
    await db.query("UPDATE payments SET status = 'refunded' WHERE booking_id = ?", [id]);

    // Free up slot (mark as available)
    await db.query("UPDATE slots SET status = 'available' WHERE id = ?", [booking.slot_id]);

    // Deduct loyalty points rewarded
    const pointsToDeduct = Math.floor(booking.total_amount);
    await db.query(
      'UPDATE users SET loyalty_points = MAX(0, loyalty_points - ?) WHERE id = ?',
      [pointsToDeduct, booking.user_id]
    );

    // PERSISTENT ADMIN CANCEL NOTIFICATION
    if (req.user.role === 'admin' && booking.user_id !== req.user.id) {
      // Find slot name & floor
      const slotResult = await db.query('SELECT name, floor FROM slots WHERE id = ?', [booking.slot_id]);
      const slotName = slotResult[0]?.name || 'Unknown';
      const slotFloor = slotResult[0]?.floor || 1;
      
      const alertMsg = `⚠️ Your booking for Floor ${slotFloor} / Slot ${slotName} has been cancelled by an administrator. A full refund of $${booking.total_amount} has been processed back to your card.`;
      
      await db.query(
        'INSERT INTO notifications (user_id, message, is_read) VALUES (?, ?, ?)',
        [booking.user_id, alertMsg, 0]
      );
    }

    res.json({ message: 'Booking successfully cancelled. Refund processed.' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Internal server error during cancellation' });
  }
};

export const autoCompleteExpiredBookings = async () => {
  try {
    const now = new Date().toISOString();
    // Get all active bookings that have reached their end_time
    const expiredBookings = await db.query(
      "SELECT id, slot_id FROM bookings WHERE status = 'active' AND end_time <= ?",
      [now]
    );

    if (expiredBookings.length > 0) {
      console.log(`[Auto-Complete] Found ${expiredBookings.length} expired bookings. Updating status...`);
      for (const booking of expiredBookings) {
        // Update booking status to completed
        await db.query("UPDATE bookings SET status = 'completed' WHERE id = ?", [booking.id]);
        
        // Free up slot (mark as available) if no other active booking is on it
        const activeForSlot = await db.query(
          "SELECT id FROM bookings WHERE slot_id = ? AND status = 'active'",
          [booking.slot_id]
        );
        if (activeForSlot.length === 0) {
          await db.query("UPDATE slots SET status = 'available' WHERE id = ?", [booking.slot_id]);
        }
      }
    }
  } catch (error) {
    console.error('Error in autoCompleteExpiredBookings:', error);
  }
};
