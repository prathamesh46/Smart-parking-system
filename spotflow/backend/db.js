// db.js — Dual-Database Adapter Engine
// Tries MySQL first; falls back to SQLite automatically

const mysql = require('mysql2/promise');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let db = null;
let dbType = null; // 'mysql' | 'sqlite'

// ── MySQL config (reads from env or uses defaults) ──────────────────────────
const MYSQL_CONFIG = {
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '3306'),
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASS     || '',
  database: process.env.DB_NAME     || 'spotflow',
  connectTimeout: 3000,
};

// ── Unified query interface ──────────────────────────────────────────────────
async function query(sql, params = []) {
  if (dbType === 'mysql') {
    const [rows] = await db.execute(sql, params);
    return rows;
  } else {
    // SQLite: convert ? placeholders and run
    const stmt = db.prepare(sql);
    const isSelect = sql.trim().toUpperCase().startsWith('SELECT');
    if (isSelect) {
      return stmt.all(...params);
    } else {
      const info = stmt.run(...params);
      return { insertId: info.lastInsertRowid, affectedRows: info.changes };
    }
  }
}

// ── SQLite schema ────────────────────────────────────────────────────────────
function initSQLite() {
  const dbPath = path.join(__dirname, 'spotflow.sqlite');
  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      loyalty_points INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'standard',
      status TEXT DEFAULT 'available',
      price_multiplier REAL DEFAULT 1.0,
      floor INTEGER DEFAULT 1,
      x_pos INTEGER DEFAULT 0,
      y_pos INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      slot_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'active',
      qr_code_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (slot_id) REFERENCES slots(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      status TEXT DEFAULT 'completed',
      payment_method TEXT DEFAULT 'card',
      card_last4 TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );
  `);

  return sqlite;
}

// ── MySQL schema ─────────────────────────────────────────────────────────────
async function initMySQL(pool) {
  await pool.execute(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user','admin') DEFAULT 'user',
    loyalty_points INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await pool.execute(`CREATE TABLE IF NOT EXISTS slots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(20) NOT NULL,
    type ENUM('standard','premium','ev','disabled') DEFAULT 'standard',
    status ENUM('available','occupied','reserved','maintenance') DEFAULT 'available',
    price_multiplier DECIMAL(4,2) DEFAULT 1.00,
    floor INT DEFAULT 1,
    x_pos INT DEFAULT 0,
    y_pos INT DEFAULT 0
  )`);

  await pool.execute(`CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    slot_id INT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    total_amount DECIMAL(10,2) DEFAULT 0,
    status ENUM('active','completed','cancelled') DEFAULT 'active',
    qr_code_token VARCHAR(64),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (slot_id) REFERENCES slots(id)
  )`);

  await pool.execute(`CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('completed','failed','refunded') DEFAULT 'completed',
    payment_method VARCHAR(50) DEFAULT 'card',
    card_last4 VARCHAR(4),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
  )`);
}

// ── Seed data ────────────────────────────────────────────────────────────────
async function seedData() {
  const bcrypt = require('bcryptjs');

  // Check if already seeded
  const users = await query('SELECT id FROM users LIMIT 1');
  if (users.length > 0) return;

  console.log('🌱 Seeding database...');

  const demoHash  = await bcrypt.hash('demo123', 10);
  const adminHash = await bcrypt.hash('admin123', 10);

  await query(`INSERT INTO users (name, email, password, role, loyalty_points) VALUES (?,?,?,?,?)`,
    ['Demo Driver', 'demo@spotflow.com', demoHash, 'user', 150]);
  await query(`INSERT INTO users (name, email, password, role, loyalty_points) VALUES (?,?,?,?,?)`,
    ['Admin User', 'admin@spotflow.com', adminHash, 'admin', 0]);

  // Floor 1: 20 slots (4 rows × 5 cols)
  const slotDefs = [];
  const types = ['standard','standard','standard','premium','ev'];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const idx = row * 5 + col;
      const name = `A${idx + 1}`;
      const type = types[col % types.length];
      const multiplier = type === 'ev' ? 1.8 : type === 'premium' ? 1.5 : 1.0;
      const status = [0,5,12,17].includes(idx) ? 'occupied' :
                     [3,9].includes(idx)       ? 'reserved' :
                     idx === 14               ? 'maintenance' : 'available';
      slotDefs.push([name, type, status, multiplier, 1, col * 120 + 20, row * 100 + 20]);
    }
  }
  // Floor 2: 20 slots
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const idx = row * 5 + col;
      const name = `B${idx + 1}`;
      const type = types[(col + 2) % types.length];
      const multiplier = type === 'ev' ? 1.8 : type === 'premium' ? 1.5 : 1.0;
      const status = [2,7,11].includes(idx) ? 'occupied' : 'available';
      slotDefs.push([name, type, status, multiplier, 2, col * 120 + 20, row * 100 + 20]);
    }
  }

  for (const s of slotDefs) {
    await query(`INSERT INTO slots (name,type,status,price_multiplier,floor,x_pos,y_pos) VALUES (?,?,?,?,?,?,?)`, s);
  }

  console.log('✅ Seed complete — 40 slots, 2 users');
}

// ── Boot ─────────────────────────────────────────────────────────────────────
async function connect() {
  // 1. Try MySQL
  try {
    const pool = mysql.createPool({ ...MYSQL_CONFIG, waitForConnections: true, connectionLimit: 10 });
    await pool.execute('SELECT 1'); // test connection
    await initMySQL(pool);
    db = pool;
    dbType = 'mysql';
    console.log('✅ Connected to MySQL');
  } catch (err) {
    // 2. Fall back to SQLite
    console.warn('⚠️  MySQL unavailable — falling back to SQLite');
    console.warn('   To use MySQL, set DB_HOST / DB_USER / DB_PASS / DB_NAME env vars');
    console.warn('   and ensure MySQL is running with database "spotflow" created.\n');
    db = initSQLite();
    dbType = 'sqlite';
    console.log('✅ Connected to SQLite (spotflow.sqlite)');
  }

  await seedData();
  return { query, dbType };
}

module.exports = { connect, query: (...args) => query(...args), getType: () => dbType };
