import mysql from 'mysql2/promise';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let mysqlPool = null;
let sqliteDb = null;
let dbType = 'mysql';

// Get connection properties
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'spotflow'
};

// Initialize connection
async function initDatabase() {
  try {
    console.log('⚡ SpotFlow DB Engine: Attempting to connect to MySQL database...');
    
    // Create temporary connection without database name first to see if MySQL is running
    // and to allow auto-creating the database if it doesn't exist.
    const tempConnection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      connectTimeout: 2000 // Quick timeout
    });

    console.log(`✅ SpotFlow DB Engine: MySQL server reached. Checking database "${dbConfig.database}"...`);
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await tempConnection.end();

    // Now establish connection pool with the active database
    mysqlPool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test query to make sure pool is operational
    const [rows] = await mysqlPool.query('SELECT 1');
    dbType = 'mysql';
    console.log('💎 SpotFlow DB Engine: Connected to MySQL database successfully [Pool Active]');
  } catch (error) {
    console.warn('\n⚠️  [DATABASE WARNING] MySQL Database is unreachable or not configured.');
    console.warn(`Reason: ${error.message}`);
    console.warn('🚀 [FALLBACK ACTIVE] SpotFlow will run seamlessly using a local SQLite database file.\n');
    
    dbType = 'sqlite';
    const dbPath = join(__dirname, '..', 'spotflow.db');
    
    // Ensure parent directory exists
    const dbDir = dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    sqliteDb = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('❌ Failed to initialize SQLite database:', err.message);
      } else {
        console.log(`💾 SpotFlow DB Engine: SQLite database successfully active at: ${dbPath}`);
      }
    });

    // Enable foreign keys in SQLite
    sqliteDb.run('PRAGMA foreign_keys = ON');
  }
}

// Call database initialization immediately
await initDatabase();

/**
 * Universal Query Executor
 * Abstracts the database technology (MySQL or SQLite) completely from controllers.
 * Handles parameter binding conversions (? for MySQL/SQLite) and standardizes results.
 */
export async function query(sql, params = []) {
  if (dbType === 'mysql') {
    const [results] = await mysqlPool.query(sql, params);
    
    // MySQL INSERT response returns an object with insertId, standardize it
    if (results && results.insertId !== undefined) {
      return { insertId: results.insertId, affectedRows: results.affectedRows };
    }
    return results;
  } else {
    // SQLite execution wrapper wrapped in Promises
    return new Promise((resolve, reject) => {
      // Normalize SQL: MySQL uses backticks ``, SQLite supports them too.
      // SQLite also supports standard SQL syntax.
      
      const isSelect = sql.trim().toUpperCase().startsWith('SELECT');
      
      if (isSelect) {
        sqliteDb.all(sql, params, (err, rows) => {
          if (err) {
            console.error('SQLite query error:', err, 'SQL:', sql);
            reject(err);
          } else {
            resolve(rows);
          }
        });
      } else {
        sqliteDb.run(sql, params, function (err) {
          if (err) {
            console.error('SQLite execute error:', err, 'SQL:', sql);
            reject(err);
          } else {
            resolve({
              insertId: this.lastID,
              affectedRows: this.changes
            });
          }
        });
      }
    });
  }
}

/**
 * Returns the currently active database technology name.
 */
export function getDbType() {
  return dbType;
}

export default {
  query,
  getDbType
};
