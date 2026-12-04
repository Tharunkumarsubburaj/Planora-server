import { pool } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { toIsoTimestamp } from '../utils/dates.js';

// Every query below is scoped by user_id, which always comes from the verified JWT.

const COLUMNS =
  'id, title, description, priority, due_date, status, created_at, updated_at';

// Column and direction names cannot be bound as parameters, so they come only from these maps.
const ORDER_CLAUSES = {
  created_at: {
    asc: 'created_at ASC, id ASC',
    desc: 'created_at DESC, id DESC',
  },
  due_date: {
    // Tasks without a due date are listed last in both directions.
    asc: 'due_date IS NULL, due_date ASC, id ASC',
    desc: 'due_date IS NULL, due_date DESC, id DESC',
  },
};

const UPDATABLE = ['title', 'description', 'priority', 'due_date', 'status'];

const toTask = (row, today) => ({
  id: row.id,
  title: row.title,
  description: row.description ?? '',
  priority: row.priority,
  dueDate: row.due_date,
  status: row.status,
  isOverdue: Boolean(row.due_date && row.due_date < today && row.status !== 'completed'),
  createdAt: toIsoTimestamp(row.created_at),
  updatedAt: toIsoTimestamp(row.updated_at),
});

const escapeLike = (value) => value.replace(/[!%_]/g, '!$&');

export async function getTask(userId, taskId, today) {
  const [rows] = await pool.execute(
    `SELECT ${COLUMNS} FROM tasks WHERE id = ? AND user_id = ?`,
    [taskId, userId],
  );
  // Another user's task is reported as missing, so ids cannot be probed.
  if (!rows[0]) throw new ApiError(404, 'Task not found.');
  return toTask(rows[0], today);
}

export async function listTasks(userId, filters) {
  const { search, status, priority, overdue, sortBy, order, page, limit, today } = filters;
  const where = ['user_id = ?'];
  const params = [userId];

  if (search) {
    where.push("title LIKE ? ESCAPE '!'");
    params.push(`%${escapeLike(search)}%`);
  }
  if (status === 'open') {
    where.push("status <> 'completed'");
  } else if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (priority) {
    where.push('priority = ?');
    params.push(priority);
  }
  if (overdue) {
    where.push("due_date < ? AND status <> 'completed'");
    params.push(today);
  }

  const whereSql = where.join(' AND ');
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM tasks WHERE ${whereSql}`,
    params,
  );
  const total = Number(countRows[0].total);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  // LIMIT and OFFSET are bound as strings: MySQL 8.0.22+ rejects numeric
  // values for them in prepared statements sent by mysql2.
  // const [rows] = await pool.execute(
  //   `SELECT ${COLUMNS} FROM tasks WHERE ${whereSql}
  //    ORDER BY ${ORDER_CLAUSES[sortBy][order]}
  //    LIMIT ? OFFSET ?`,
  //   [...params, String(limit), String((currentPage - 1) * limit)],
  // );

  // Validate pagination values as integers
const safeLimit = Math.max(1, Math.min(100, Math.trunc(Number(limit) || 10)));
const safeOffset = Math.max(0, (currentPage - 1) * safeLimit);

// Execute pagination query
const [rows] = await pool.execute(
  `SELECT ${COLUMNS} FROM tasks WHERE ${whereSql}
   ORDER BY ${ORDER_CLAUSES[sortBy][order]}
   LIMIT ${safeLimit} OFFSET ${safeOffset}`,
  params,
);

  // return {
  //   tasks: rows.map((row) => toTask(row, today)),
  //   pagination: { page: currentPage, limit, total, totalPages },
  // };

  return {
  tasks: rows.map((row) => toTask(row, today)),
  pagination: {
    page: currentPage,
    limit: safeLimit,
    total,
    totalPages,
  },
};
}

export async function createTask(userId, task, today) {
  const [result] = await pool.execute(
    `INSERT INTO tasks (user_id, title, description, priority, due_date, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, task.title, task.description, task.priority, task.due_date, task.status],
  );
  return getTask(userId, result.insertId, today);
}

export async function updateTask(userId, taskId, changes, today) {
  const fields = UPDATABLE.filter((field) => changes[field] !== undefined);
  const [result] = await pool.execute(
    `UPDATE tasks SET ${fields.map((field) => `${field} = ?`).join(', ')}
     WHERE id = ? AND user_id = ?`,
    [...fields.map((field) => changes[field]), taskId, userId],
  );
  if (result.affectedRows === 0) throw new ApiError(404, 'Task not found.');
  return getTask(userId, taskId, today);
}

export async function deleteTask(userId, taskId) {
  const [result] = await pool.execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', [
    taskId,
    userId,
  ]);
  if (result.affectedRows === 0) throw new ApiError(404, 'Task not found.');
}

export async function getStatistics(userId, today) {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
       SUM(CASE WHEN due_date < ? AND status <> 'completed' THEN 1 ELSE 0 END) AS overdue
     FROM tasks WHERE user_id = ?`,
    [today, userId],
  );
  const row = rows[0];
  // SUM returns NULL for an empty set and a string DECIMAL in MySQL.
  return {
    total: Number(row.total),
    completed: Number(row.completed ?? 0),
    pending: Number(row.pending ?? 0),
    inProgress: Number(row.in_progress ?? 0),
    overdue: Number(row.overdue ?? 0),
  };
}
