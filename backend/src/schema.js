import db from './db.js';
import bcrypt from 'bcryptjs';

export async function initializeSchema() {
  const dbType = db.getDbType();
  console.log(`🔨 Smart Parking System Schema: Initializing tables for active engine [${dbType.toUpperCase()}]...`);

  try {
    // 1. Create Users Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(50) DEFAULT 'user',
          loyalty_points INT DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT DEFAULT 'user',
          loyalty_points INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
    }

    // 1.5. Create Parking Areas Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS parking_areas (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          owner_id INT NOT NULL,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS parking_areas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          owner_id INTEGER NOT NULL,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
        );
      `);
    }

    // 2. Create Slots Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS slots (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(50) UNIQUE NOT NULL,
          type VARCHAR(50) NOT NULL, -- 'compact', 'standard', 'suv', 'ev'
          status VARCHAR(50) DEFAULT 'available', -- 'available', 'occupied', 'reserved', 'maintenance'
          price_multiplier DECIMAL(3, 2) DEFAULT 1.00,
          floor INT DEFAULT 1,
          x_pos INT NOT NULL,
          y_pos INT NOT NULL,
          owner_id INT,
          parking_area_id INT,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
          FOREIGN KEY (parking_area_id) REFERENCES parking_areas(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS slots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          type TEXT NOT NULL,
          status TEXT DEFAULT 'available',
          price_multiplier REAL DEFAULT 1.00,
          floor INTEGER DEFAULT 1,
          x_pos INTEGER NOT NULL,
          y_pos INTEGER NOT NULL,
          owner_id INTEGER,
          parking_area_id INTEGER,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
          FOREIGN KEY (parking_area_id) REFERENCES parking_areas(id) ON DELETE SET NULL
        );
      `);
    }

    // 3. Create Bookings Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS bookings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          slot_id INT NOT NULL,
          start_time DATETIME NOT NULL,
          end_time DATETIME NOT NULL,
          total_amount DECIMAL(10, 2) NOT NULL,
          status VARCHAR(50) DEFAULT 'active', -- 'active', 'completed', 'cancelled'
          qr_code_token VARCHAR(255) UNIQUE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS bookings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          slot_id INTEGER NOT NULL,
          start_time DATETIME NOT NULL,
          end_time DATETIME NOT NULL,
          total_amount REAL NOT NULL,
          status TEXT DEFAULT 'active',
          qr_code_token TEXT UNIQUE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE
        );
      `);
    }

    // 4. Create Payments Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS payments (
          id INT AUTO_INCREMENT PRIMARY KEY,
          booking_id INT NOT NULL,
          amount DECIMAL(10, 2) NOT NULL,
          status VARCHAR(50) DEFAULT 'paid', -- 'paid', 'refunded'
          payment_method VARCHAR(50) DEFAULT 'card',
          card_last4 VARCHAR(4) NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          booking_id INTEGER NOT NULL,
          amount REAL NOT NULL,
          status TEXT DEFAULT 'paid',
          payment_method TEXT DEFAULT 'card',
          card_last4 TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
        );
      `);
    }

    // 4.5. Create Notifications Table
    if (dbType === 'mysql') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          message TEXT NOT NULL,
          is_read TINYINT DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          message TEXT NOT NULL,
          is_read INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
      `);
    }

    // 4.6. Alter Slots Table to add parking_area_id if not exists
    // Redundant migration removed: parking_area_id column already defined in slots table.
// No further action required.

    console.log('✅ Smart Parking System Schema: Database tables verified successfully.');

    // 5. Seed Users
    const usersCountResult = await db.query('SELECT COUNT(*) as count FROM users');
    const usersCount = dbType === 'mysql' ? usersCountResult[0].count : usersCountResult[0].count;

    if (usersCount === 0) {
      console.log('🌱 Smart Parking System Seeder: Seeding default users...');
      const adminPass = await bcrypt.hash('admin123', 10);
      const demoPass = await bcrypt.hash('demo123', 10);

      await db.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['Smart Parking Admin', 'admin@smartparking.com', adminPass, 'admin']
      );
      await db.query(
        'INSERT INTO users (name, email, password, role, loyalty_points) VALUES (?, ?, ?, ?, ?)',
        ['Demo Driver', 'demo@smartparking.com', demoPass, 'user', 120]
      );
      console.log('✅ Smart Parking System Seeder: Standard credentials created (admin@smartparking.com / admin123; demo@smartparking.com / demo123).');
    }

    // 6. Seed Parking Slots (Disabled to allow custom slot management)
    const slotsCountResult = await db.query('SELECT COUNT(*) as count FROM slots');
    const slotsCount = dbType === 'mysql' ? slotsCountResult[0].count : slotsCountResult[0].count;

    if (false && slotsCount === 0) {
      console.log('🌱 Smart Parking System Seeder: Seeding default parking slots...');

      // Design slot coordinates for a 2-floor layout map.
      // x_pos and y_pos represent grid percentages or coordinate mappings (e.g. 0 to 100).
      // Let's create Floor 1 (Slots 101 - 112) and Floor 2 (Slots 201 - 212).
      const initialSlots = [
        // FLOOR 1 - Main Floor
        { name: '101', type: 'standard', status: 'available', price_multiplier: 1.0, floor: 1, x_pos: 10, y_pos: 15 },
        { name: '102', type: 'standard', status: 'available', price_multiplier: 1.0, floor: 1, x_pos: 25, y_pos: 15 },
        { name: '103', type: 'compact',  status: 'available', price_multiplier: 0.8, floor: 1, x_pos: 40, y_pos: 15 },
        { name: '104', type: 'compact',  status: 'available', price_multiplier: 0.8, floor: 1, x_pos: 55, y_pos: 15 },
        { name: '105', type: 'ev',       status: 'available', price_multiplier: 1.3, floor: 1, x_pos: 70, y_pos: 15 },
        { name: '106', type: 'ev',       status: 'occupied',  price_multiplier: 1.3, floor: 1, x_pos: 85, y_pos: 15 },
        
        { name: '107', type: 'suv',      status: 'available', price_multiplier: 1.2, floor: 1, x_pos: 10, y_pos: 65 },
        { name: '108', type: 'suv',      status: 'available', price_multiplier: 1.2, floor: 1, x_pos: 25, y_pos: 65 },
        { name: '109', type: 'standard', status: 'available', price_multiplier: 1.0, floor: 1, x_pos: 40, y_pos: 65 },
        { name: '110', type: 'standard', status: 'maintenance', price_multiplier: 1.0, floor: 1, x_pos: 55, y_pos: 65 },
        { name: '111', type: 'ev',       status: 'available', price_multiplier: 1.3, floor: 1, x_pos: 70, y_pos: 65 },
        { name: '112', type: 'compact',  status: 'available', price_multiplier: 0.8, floor: 1, x_pos: 85, y_pos: 65 },

        // FLOOR 2 - Upper Floor
        { name: '201', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 10, y_pos: 15 },
        { name: '202', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 25, y_pos: 15 },
        { name: '203', type: 'compact',  status: 'available', price_multiplier: 0.7, floor: 2, x_pos: 40, y_pos: 15 },
        { name: '204', type: 'compact',  status: 'available', price_multiplier: 0.7, floor: 2, x_pos: 55, y_pos: 15 },
        { name: '205', type: 'suv',      status: 'available', price_multiplier: 1.1, floor: 2, x_pos: 70, y_pos: 15 },
        { name: '206', type: 'suv',      status: 'occupied',  price_multiplier: 1.1, floor: 2, x_pos: 85, y_pos: 15 },

        { name: '207', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 10, y_pos: 65 },
        { name: '208', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 25, y_pos: 65 },
        { name: '209', type: 'compact',  status: 'available', price_multiplier: 0.7, floor: 2, x_pos: 40, y_pos: 65 },
        { name: '210', type: 'compact',  status: 'available', price_multiplier: 0.7, floor: 2, x_pos: 55, y_pos: 65 },
        { name: '211', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 70, y_pos: 65 },
        { name: '212', type: 'standard', status: 'available', price_multiplier: 0.9, floor: 2, x_pos: 85, y_pos: 65 }
      ];

      for (const slot of initialSlots) {
        await db.query(
          'INSERT INTO slots (name, type, status, price_multiplier, floor, x_pos, y_pos) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [slot.name, slot.type, slot.status, slot.price_multiplier, slot.floor, slot.x_pos, slot.y_pos]
        );
      }
      console.log(`✅ Smart Parking System Seeder: Seeded ${initialSlots.length} default parking slots.`);
    }

  } catch (err) {
    console.error('❌ Failed to initialize schema or seed database:', err);
    throw err;
  }
}
