// Date helpers kept dependency-free and timezone-safe (all dates are handled as
// local "YYYY-MM-DD" strings so the clinic's local day is always respected).

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Today's date as "YYYY-MM-DD" in the local timezone. */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Parse a "YYYY-MM-DD" string into local [year, month, day] numbers. */
export function parseISODate(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

/** Format a "YYYY-MM-DD" string as a friendly Indian-style label. */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatDateLong(date: string): string {
  const [y, m, d] = parseISODate(date);
  const dt = new Date(y, m - 1, d);
  return `${WEEKDAYS[dt.getDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

/** Add (or subtract) whole days from a "YYYY-MM-DD" string. */
export function addDaysISO(date: string, days: number): string {
  const [y, m, d] = parseISODate(date);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}
