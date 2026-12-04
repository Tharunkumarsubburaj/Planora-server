import { ApiError } from './ApiError.js';
import { isValidDateString, serverToday } from './dates.js';

export const PRIORITIES = ['low', 'medium', 'high'];
export const STATUSES = ['pending', 'in_progress', 'completed'];
export const SORT_FIELDS = ['created_at', 'due_date'];
export const SORT_ORDERS = ['asc', 'desc'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_DESCRIPTION = 5000;

function assertNoErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, 'Please correct the highlighted fields.', errors);
  }
}

const asObject = (body) => (body && typeof body === 'object' && !Array.isArray(body) ? body : {});
const asTrimmed = (value) => (typeof value === 'string' ? value.trim() : '');
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export function validateRegistration(body) {
  const input = asObject(body);
  const errors = {};
  const fullName = asTrimmed(input.fullName);
  const email = asTrimmed(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const confirmPassword = typeof input.confirmPassword === 'string' ? input.confirmPassword : '';

  if (fullName.length < 2 || fullName.length > 150) {
    errors.fullName = 'Full name must be between 2 and 150 characters.';
  }
  if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  // bcrypt only reads the first 72 bytes of a password.
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    errors.password = 'Password must be at least 8 characters and at most 72 bytes.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must include at least one letter and one number.';
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  assertNoErrors(errors);
  return { fullName, email, password };
}

export function validateLogin(body) {
  const input = asObject(body);
  const errors = {};
  const email = asTrimmed(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';

  if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';

  assertNoErrors(errors);
  return { email, password };
}

/**
 * Validates a task payload. With partial = true only the supplied fields are
 * checked and returned (used by updates).
 */
export function validateTask(body, { partial = false } = {}) {
  const input = asObject(body);
  const errors = {};
  const task = {};

  if (!partial || has(input, 'title')) {
    const title = asTrimmed(input.title);
    if (!title) errors.title = 'Task title is required.';
    else if (title.length > 255) errors.title = 'Title cannot exceed 255 characters.';
    else task.title = title;
  }

  if (!partial || has(input, 'description')) {
    const raw = input.description ?? '';
    if (typeof raw !== 'string') errors.description = 'Description must be text.';
    else if (raw.trim().length > MAX_DESCRIPTION) {
      errors.description = `Description cannot exceed ${MAX_DESCRIPTION} characters.`;
    } else task.description = raw.trim() || null;
  }

  if (!partial || has(input, 'priority')) {
    const priority = input.priority ?? 'medium';
    if (!PRIORITIES.includes(priority)) errors.priority = 'Priority must be low, medium or high.';
    else task.priority = priority;
  }

  if (!partial || has(input, 'dueDate')) {
    const dueDate = input.dueDate ?? '';
    if (dueDate === '') task.due_date = null;
    else if (!isValidDateString(dueDate)) errors.dueDate = 'Enter a valid due date.';
    else task.due_date = dueDate;
  }

  if (!partial || has(input, 'status')) {
    const status = input.status ?? 'pending';
    if (!STATUSES.includes(status)) {
      errors.status = 'Status must be pending, in_progress or completed.';
    } else task.status = status;
  }

  assertNoErrors(errors);
  if (Object.keys(task).length === 0) {
    throw new ApiError(422, 'Provide at least one field to update.');
  }
  return task;
}

export function validateStatus(body) {
  const { status } = asObject(body);
  if (!STATUSES.includes(status)) {
    throw new ApiError(422, 'Status must be pending, in_progress or completed.', {
      status: 'Invalid status.',
    });
  }
  return status;
}

export function validateId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(String(value)) || id < 1 || id > 2147483647) {
    throw new ApiError(400, 'Invalid task id.');
  }
  return id;
}

/** The client sends its local date so "overdue" matches the user's calendar. */
export function resolveToday(value) {
  if (value === undefined || value === '') return serverToday();
  if (!isValidDateString(value)) throw new ApiError(422, 'today must be a YYYY-MM-DD date.');
  return value;
}

export function validateListQuery(query) {
  const errors = {};

  const read = (key, fallback = '') => {
    const value = query[key];
    if (value === undefined || value === '') return fallback;
    if (typeof value !== 'string') {
      errors[key] = `${key} must be a single value.`;
      return fallback;
    }
    return value;
  };

  const oneOf = (key, allowed, fallback = '') => {
    const value = read(key, fallback);
    if (value !== fallback && !allowed.includes(value)) {
      errors[key] = `${key} must be one of: ${allowed.join(', ')}.`;
    }
    return value;
  };

  const integer = (key, fallback, max) => {
    const value = read(key, String(fallback));
    const number = Number(value);
    if (!/^\d+$/.test(value) || number < 1 || number > max) {
      errors[key] = `${key} must be a whole number from 1 to ${max}.`;
      return fallback;
    }
    return number;
  };

  const filters = {
    search: read('search').trim().slice(0, 255),
    // "open" means every task that is not completed.
    status: oneOf('status', [...STATUSES, 'open']),
    priority: oneOf('priority', PRIORITIES),
    overdue: oneOf('overdue', ['true', 'false']) === 'true',
    sortBy: oneOf('sortBy', SORT_FIELDS, 'created_at'),
    order: oneOf('order', SORT_ORDERS, 'desc'),
    page: integer('page', 1, 100000),
    limit: integer('limit', 8, 100),
  };

  assertNoErrors(errors);
  return { ...filters, today: resolveToday(query.today) };
}
