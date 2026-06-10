// server.js — SpotFlow Express API
const express  = require('express');
const cors     = require('cors');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');
const { connect, query } = require('./db');

const app    = express();
const PORT   = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || 'spotflow_dev_secret_2024';

const BASE_RATE = 2.5; // $ per hour base

app.use(cors({ origin: '*' }));
app.use(express.json());

// ── Auth middleware ──────────────────────────────────────────────────────────
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

// ── Dynamic pricing ──────────────────────────────────────────────────────────
async function calcPrice(slotId, startTime, endTime) {
  const slots    = await query('SELECT * FROM slots WHERE id = ?', [slotId]);
  if (!slots.length) return 0;
  const slot     = slots[0];
  const hours    = Math.max(0.5, (new Date(endTime) - new Date(startTime)) / 3600000);

  // Occupancy-based surge
  const allSlots  = await query('SELECT status FROM slots WHERE floor = ?', [slot.floor]);
  const occupied  = allSlots.filter(s => s.status === 'occupied' || s.status === 'reserved').length;
  const rate      = occupied / allSlots.length;
  const surge     = rate > 0.8 ? 1.5 : rate > 0.6 ? 1.25 : 1.0;

  // Time-based premium
  const hour     = new Date(startTime).getHours();
  const isWeekend = [0, 6].includes(new Date(startTime).getDay());
  const timeMult = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19) ? 1.3
                 : isWeekend ? 1.2 : 1.0;

  return parseFloat((BASE_RATE * hours * slot.price_multiplier * surge * timeMult).toFixed(2));
}

// ═══════════════════════════════════════════════════════════════════════════
//  AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const result = await query('INSERT INTO users (name,email,password) VALUES (?,?,?)', [name, email, hash]);
    const id = result.insertId;
    const token = jwt.sign({ id, name, email, role: 'user' }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id, name, email, role: 'user', loyalty_points: 0 } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const rows = await query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
    const user = rows[0];
    const ok   = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      SECRET, { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, loyalty_points: user.loyalty_points } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/auth/me', auth, async (req, res) => {
  const rows = await query('SELECT id,name,email,role,loyalty_points,created_at FROM users WHERE id = ?', [req.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

// ═══════════════════════════════════════════════════════════════════════════
//  SLOTS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/slots', auth, async (req, res) => {
  const { floor } = req.query;
  const slots = floor
    ? await query('SELECT * FROM slots WHERE floor = ? ORDER BY name', [floor])
    : await query('SELECT * FROM slots ORDER BY floor, name');
  res.json(slots);
});

app.get('/api/slots/:id/price', auth, async (req, res) => {
  const { startTime, endTime } = req.query;
  const price = await calcPrice(req.params.id, startTime, endTime);
  res.json({ price });
});

// Admin: toggle slot maintenance
app.patch('/api/slots/:id/status', auth, adminOnly, async (req, res) => {
  const { status } = req.body;
  const valid = ['available','occupied','reserved','maintenance'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  await query('UPDATE slots SET status = ? WHERE id = ?', [status, req.params.id]);
  const rows = await query('SELECT * FROM slots WHERE id = ?', [req.params.id]);
  res.json(rows[0]);
});

// ═══════════════════════════════════════════════════════════════════════════
//  BOOKINGS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/bookings', auth, async (req, res) => {
  const userId = req.user.id;
  const rows = await query(`
    SELECT b.*, s.name AS slot_name, s.type AS slot_type, s.floor
    FROM bookings b
    JOIN slots s ON b.slot_id = s.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `, [userId]);
  res.json(rows);
});

app.get('/api/bookings/:id', auth, async (req, res) => {
  const rows = await query(`
    SELECT b.*, s.name AS slot_name, s.type AS slot_type, s.floor,
           p.card_last4, p.payment_method
    FROM bookings b
    JOIN slots s ON b.slot_id = s.id
    LEFT JOIN payments p ON p.booking_id = b.id
    WHERE b.id = ? AND b.user_id = ?
  `, [req.params.id, req.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Booking not found' });
  res.json(rows[0]);
});

app.post('/api/bookings', auth, async (req, res) => {
  try {
    const { slot_id, start_time, end_time, card_last4 } = req.body;
    if (!slot_id || !start_time || !end_time)
      return res.status(400).json({ error: 'slot_id, start_time, end_time required' });

    // Check slot availability
    const slots = await query('SELECT * FROM slots WHERE id = ?', [slot_id]);
    if (!slots.length) return res.status(404).json({ error: 'Slot not found' });
    const slot = slots[0];
    if (slot.status !== 'available')
      return res.status(409).json({ error: `Slot is ${slot.status}` });

    const total   = await calcPrice(slot_id, start_time, end_time);
    const token   = crypto.randomBytes(16).toString('hex');

    // Create booking
    const result = await query(
      `INSERT INTO bookings (user_id,slot_id,start_time,end_time,total_amount,status,qr_code_token)
       VALUES (?,?,?,?,?,'active',?)`,
      [req.user.id, slot_id, start_time, end_time, total, token]
    );
    const bookingId = result.insertId;

    // Mark slot reserved
    await query('UPDATE slots SET status = ? WHERE id = ?', ['reserved', slot_id]);

    // Record payment
    await query(
      `INSERT INTO payments (booking_id,amount,status,payment_method,card_last4) VALUES (?,?,'completed','card',?)`,
      [bookingId, total, card_last4 || '0000']
    );

    // Award loyalty (1 pt per dollar)
    await query('UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?',
      [Math.floor(total), req.user.id]);

    const booking = await query(`
      SELECT b.*, s.name AS slot_name, s.type AS slot_type, s.floor
      FROM bookings b JOIN slots s ON b.slot_id = s.id
      WHERE b.id = ?
    `, [bookingId]);

    res.status(201).json(booking[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.patch('/api/bookings/:id/cancel', auth, async (req, res) => {
  const rows = await query('SELECT * FROM bookings WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  if (rows[0].status !== 'active') return res.status(400).json({ error: 'Already cancelled/completed' });

  await query('UPDATE bookings SET status = ? WHERE id = ?', ['cancelled', req.params.id]);
  await query('UPDATE slots SET status = ? WHERE id = ?', ['available', rows[0].slot_id]);
  res.json({ message: 'Cancelled successfully' });
});

// ═══════════════════════════════════════════════════════════════════════════
//  ADMIN ROUTES
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/admin/stats', auth, adminOnly, async (req, res) => {
  const [totalBookings] = await query('SELECT COUNT(*) AS c FROM bookings');
  const [revenue]       = await query("SELECT COALESCE(SUM(amount),0) AS r FROM payments WHERE status='completed'");
  const [activeNow]     = await query("SELECT COUNT(*) AS c FROM bookings WHERE status='active'");
  const [totalUsers]    = await query('SELECT COUNT(*) AS c FROM users');
  const slotStatus      = await query('SELECT status, COUNT(*) AS c FROM slots GROUP BY status');

  // Revenue last 7 days (SQLite compatible)
  let revenueByDay;
  try {
    revenueByDay = await query(`
      SELECT DATE(created_at) AS day, COALESCE(SUM(amount),0) AS revenue
      FROM payments
      WHERE created_at >= DATE('now','-7 days')
      GROUP BY DATE(created_at)
      ORDER BY day
    `);
  } catch {
    revenueByDay = [];
  }

  // Occupancy by floor
  const occupancy = await query(`
    SELECT floor, 
           COUNT(*) AS total,
           SUM(CASE WHEN status='occupied' OR status='reserved' THEN 1 ELSE 0 END) AS taken
    FROM slots GROUP BY floor
  `);

  res.json({
    totalBookings: totalBookings.c,
    totalRevenue:  revenue.r,
    activeBookings: activeNow.c,
    totalUsers:    totalUsers.c,
    slotStatus:    slotStatus,
    revenueByDay,
    occupancy,
  });
});

app.get('/api/admin/bookings', auth, adminOnly, async (req, res) => {
  const rows = await query(`
    SELECT b.*, u.name AS user_name, u.email AS user_email,
           s.name AS slot_name, s.floor
    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN slots s ON b.slot_id = s.id
    ORDER BY b.created_at DESC
    LIMIT 100
  `);
  res.json(rows);
});

app.get('/api/admin/slots', auth, adminOnly, async (req, res) => {
  const slots = await query('SELECT * FROM slots ORDER BY floor, name');
  res.json(slots);
});

// ═══════════════════════════════════════════════════════════════════════════
//  HEALTH
// ═══════════════════════════════════════════════════════════════════════════
app.get('/api/health', (req, res) => {
  const { getType } = require('./db');
  res.json({ status: 'ok', db: getType(), time: new Date().toISOString() });
});

// ── Boot ─────────────────────────────────────────────────────────────────────
connect().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 SpotFlow API running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});
