import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { toIsoTimestamp } from '../utils/dates.js';

const SALT_ROUNDS = 12;
// Compared against when an email is unknown, so both failure paths take similar time.
const fallbackHash = bcrypt.hashSync('unused-placeholder-password', SALT_ROUNDS);

const toUser = (row) => ({
  id: row.id,
  fullName: row.full_name,
  email: row.email,
  createdAt: toIsoTimestamp(row.created_at),
});

export async function findUserById(id) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
    [id],
  );
  return rows[0] ? toUser(rows[0]) : null;
}

export async function registerUser({ fullName, email, password }) {
  const duplicate = new ApiError(409, 'An account with this email already exists.', {
    email: 'This email is already registered.',
  });

  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) throw duplicate;

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
      [fullName, email, passwordHash],
    );
    return findUserById(result.insertId);
  } catch (error) {
    // The unique index covers two registrations arriving at the same moment.
    if (error.code === 'ER_DUP_ENTRY') throw duplicate;
    throw error;
  }
}

export async function authenticateUser({ email, password }) {
  const [rows] = await pool.execute(
    'SELECT id, full_name, email, password, created_at FROM users WHERE email = ?',
    [email],
  );
  const row = rows[0];
  const matches = await bcrypt.compare(password, row ? row.password : fallbackHash);

  if (!row || !matches) throw new ApiError(401, 'Incorrect email or password.');
  return toUser(row);
}
