/** Formatting helpers. The API sends ISO 8601 strings; these accept either. */
type DateLike = Date | string | number;
const toDate = (d: DateLike) => (d instanceof Date ? d : new Date(d));

export const money = (n: number, freeLabel?: string) =>
  n === 0 && freeLabel ? freeLabel : '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

export const formatTime = (d: DateLike, opts: { hour12?: boolean; timeZone?: string } = {}) =>
  toDate(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', ...opts });

export const formatDate = (d: DateLike, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
  toDate(d).toLocaleDateString([], opts);

export const formatRange = (start: DateLike, end: DateLike) => `${formatTime(start)} – ${formatTime(end)}`;

export const sameDay = (a: DateLike, b: DateLike) => toDate(a).toDateString() === toDate(b).toDateString();

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** Monday of the week containing `d` */
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));

/** Browsers still use India's old zone name */
export const currentZoneName = (zone: string) => (zone === 'Asia/Calcutta' ? 'Asia/Kolkata' : zone);

export const detectedTimeZone = () => currentZoneName(Intl.DateTimeFormat().resolvedOptions().timeZone);

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD (used as a map key and query param) */
export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Local calendar month as YYYY-MM */
export const toMonthKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
