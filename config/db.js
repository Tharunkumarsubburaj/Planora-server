import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  ssl: {
    minVersion: 'TLSv1.2',
  },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // Return DATE and TIMESTAMP values as strings so calendar dates never shift
  // between time zones.
  dateStrings: true,
});

// Every session reads and writes timestamps in UTC.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export async function verifyDatabaseConnection() {
  // Fails fast if the credentials are wrong or the schema was not imported.
  await pool.query('SELECT 1 FROM users LIMIT 1');
  await pool.query('SELECT 1 FROM tasks LIMIT 1');
  console.log('TiDB Cloud connected successfully!');
}
