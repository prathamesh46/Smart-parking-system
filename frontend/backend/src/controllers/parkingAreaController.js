import db from '../db.js';

// Fetch all parking areas
export async function getAllAreas(req, res) {
  try {
    const areas = await db.query('SELECT * FROM parking_areas ORDER BY name ASC');
    res.json(areas);
  } catch (err) {
    console.error('Error fetching parking areas:', err);
    res.status(500).json({ error: 'Failed to fetch parking areas' });
  }
}

// Add a new parking area
export async function addParkingArea(req, res) {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Parking area name is required' });
  }
  try {
    const result = await db.query(
      'INSERT INTO parking_areas (name) VALUES (?)',
      [name.trim()]
    );
    const newId = result.insertId || (result[0] && result[0].insertId);
    res.status(201).json({ parkingArea: { id: newId, name: name.trim() } });
  } catch (err) {
    console.error('Error adding parking area:', err);
    res.status(500).json({ error: 'Failed to add parking area' });
  }
}
