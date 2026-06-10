import db from '../db.js';

export const getParkingAreas = async (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    let areas;
    if (userRole === 'admin') {
      // Admins can see all parking areas
      areas = await db.query('SELECT p.*, u.name as owner_name FROM parking_areas p JOIN users u ON p.owner_id = u.id ORDER BY p.name ASC');
    } else {
      // Owners see their own parking areas
      areas = await db.query('SELECT * FROM parking_areas WHERE owner_id = ? ORDER BY name ASC', [userId]);
    }
    res.json(areas);
  } catch (error) {
    console.error('Fetch parking areas error:', error);
    res.status(500).json({ error: 'Internal server error fetching parking areas' });
  }
};

export const addParkingArea = async (req, res) => {
  const { name } = req.body;
  const userId = req.user.id;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Parking area name is required' });
  }

  try {
    // Check if parking area with same name already exists for this owner
    const existing = await db.query('SELECT id FROM parking_areas WHERE name = ? AND owner_id = ?', [name.trim(), userId]);
    if (existing.length > 0) {
      return res.status(409).json({ error: `A parking area named "${name.trim()}" already exists.` });
    }

    const result = await db.query(
      'INSERT INTO parking_areas (name, owner_id) VALUES (?, ?)',
      [name.trim(), userId]
    );

    res.status(201).json({
      message: `Parking area "${name.trim()}" created successfully.`,
      parkingArea: {
        id: result.insertId,
        name: name.trim(),
        owner_id: userId
      }
    });
  } catch (error) {
    console.error('Add parking area error:', error);
    res.status(500).json({ error: 'Internal server error adding parking area' });
  }
};
