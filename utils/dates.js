const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** True only for real calendar dates written as YYYY-MM-DD, within MySQL's DATE range. */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function serverToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Converts a UTC "YYYY-MM-DD HH:MM:SS" value from MySQL to ISO 8601. */
export function toIsoTimestamp(value) {
  return value ? `${String(value).replace(' ', 'T')}Z` : null;
}
