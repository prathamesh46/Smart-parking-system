import db from '../db.js';

export const getAllSlots = async (req, res) => {
  try {
    const slots = await db.query(`
      SELECT s.*, p.name AS parking_area_name 
      FROM slots s 
      LEFT JOIN parking_areas p ON s.parking_area_id = p.id 
      ORDER BY s.floor ASC, s.name ASC
    `);
    res.json(slots);
  } catch (error) {
    console.error('Fetch slots error:', error);
    res.status(500).json({ error: 'Internal server error fetching slots' });
  }
};

export const updateSlotStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'available', 'occupied', 'reserved', 'maintenance'

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  const validStatuses = ['available', 'occupied', 'reserved', 'maintenance'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status type' });
  }

  try {
    const slots = await db.query('SELECT * FROM slots WHERE id = ?', [id]);
    if (slots.length === 0) {
      return res.status(404).json({ error: 'Slot not found' });
    }

    await db.query('UPDATE slots SET status = ? WHERE id = ?', [status, id]);

    res.json({
      message: `Slot status successfully updated to ${status}`,
      slot: { ...slots[0], status }
    });
  } catch (error) {
    console.error('Update slot error:', error);
    res.status(500).json({ error: 'Internal server error updating slot' });
  }
};

export const addSlot = async (req, res) => {
  const { name, type, floor, price_multiplier, address, lat, lng, x_pos, y_pos, parking_area_id } = req.body;

  if (!name || !type) {
    return res.status(400).json({ error: 'Slot name and type are required' });
  }

  const validTypes = ['standard', 'compact', 'suv', 'ev'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Invalid slot type. Must be: standard, compact, suv, or ev' });
  }

  try {
    // Check for duplicate name
    const existing = await db.query('SELECT id FROM slots WHERE name = ?', [name.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ error: `A slot named "${name}" already exists. Please use a unique ID.` });
    }

    const dbType = db.getDbType ? db.getDbType() : 'sqlite';

    // Add address and owner_id columns if not present (safe migration)
    try {
      if (dbType === 'mysql') {
        await db.query('ALTER TABLE slots ADD COLUMN address TEXT');
        await db.query('ALTER TABLE slots ADD COLUMN lat DOUBLE');
        await db.query('ALTER TABLE slots ADD COLUMN lng DOUBLE');
      } else {
        await db.query('ALTER TABLE slots ADD COLUMN address TEXT');
        await db.query('ALTER TABLE slots ADD COLUMN lat REAL');
        await db.query('ALTER TABLE slots ADD COLUMN lng REAL');
      }
    } catch (alterErr) {
      // Columns already exist — ignore
    }

    try {
      if (dbType === 'mysql') {
        await db.query('ALTER TABLE slots ADD COLUMN owner_id INT, ADD FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL');
      } else {
        await db.query('ALTER TABLE slots ADD COLUMN owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
      }
    } catch (alterErr) {
      // Columns already exist — ignore
    }

    // Determine owner ID (if user is admin, they can set it to null or specify, if owner, it's their ID)
    const ownerId = req.user.role === 'owner' ? req.user.id : null;

    // Dynamically calculate slot position to prevent overlaps on the floor layout
    const targetFloor = parseInt(floor) || 1;
    const existingSlotsOnFloor = await db.query('SELECT x_pos, y_pos FROM slots WHERE floor = ?', [targetFloor]);
    
    // Predefined grid points (6 columns, generate up to 100 rows to support 600 slots per floor)
    const gridPoints = [];
    const xCoords = [10, 25, 40, 55, 70, 85];
    for (let r = 0; r < 100; r++) {
      const y = 15 + r * 50;
      for (const x of xCoords) {
        gridPoints.push({ x, y });
      }
    }
    
    let resolvedX = null;
    let resolvedY = null;
    
    for (const point of gridPoints) {
      const isTaken = existingSlotsOnFloor.some(
        slot => Math.abs(slot.x_pos - point.x) < 5 && Math.abs(slot.y_pos - point.y) < 5
      );
      if (!isTaken) {
        resolvedX = point.x;
        resolvedY = point.y;
        break;
      }
    }
    
    // Fallback if all generated spots are taken (should not happen in ordinary cases)
    if (resolvedX === null) {
      const totalSlots = existingSlotsOnFloor.length;
      resolvedX = 10 + 15 * (totalSlots % 6);
      resolvedY = 15 + 50 * Math.floor(totalSlots / 6);
    }

    await db.query(
      'INSERT INTO slots (name, type, status, price_multiplier, floor, x_pos, y_pos, address, lat, lng, owner_id, parking_area_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        name.trim(),
        type,
        'available',
        parseFloat(price_multiplier) || 1.0,
        targetFloor,
        resolvedX,
        resolvedY,
        address || null,
        lat ? parseFloat(lat) : null,
        lng ? parseFloat(lng) : null,
        ownerId,
        parking_area_id ? parseInt(parking_area_id) : null
      ]
    );

    const newSlots = await db.query('SELECT * FROM slots WHERE name = ?', [name.trim()]);
    const newSlot = newSlots[0];

    res.status(201).json({
      message: `Parking location "${name}" added successfully and is now live.`,
      slot: newSlot
    });
  } catch (error) {
    console.error('Add slot error:', error);
    res.status(500).json({ error: 'Internal server error adding parking location' });
  }
};

export const deleteSlot = async (req, res) => {
  const { id } = req.params;

  try {
    const slots = await db.query('SELECT * FROM slots WHERE id = ?', [id]);
    if (slots.length === 0) {
      return res.status(404).json({ error: 'Slot not found' });
    }

    const slot = slots[0];

    // Ownership check: Owners can only delete slots they own, admins can delete any
    if (req.user.role !== 'admin' && Number(slot.owner_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Unauthorized to delete this parking location' });
    }

    // Check if there are active bookings for this slot
    const activeBookings = await db.query(
      "SELECT id FROM bookings WHERE slot_id = ? AND status = 'active'",
      [id]
    );
    if (activeBookings.length > 0) {
      return res.status(400).json({ error: 'Cannot delete slot with active bookings. Cancel those bookings first.' });
    }

    await db.query('DELETE FROM slots WHERE id = ?', [id]);

    res.json({ message: `Slot "${slot.name}" has been removed from the system.` });
  } catch (error) {
    console.error('Delete slot error:', error);
    res.status(500).json({ error: 'Internal server error deleting slot' });
  }
};
