/** Formatting helpers. The API sends ISO 8601 strings; these accept either. */
type DateLike = Date | string | number;
const toDate = (d: DateLike) => (d instanceof Date ? d : new Date(d));

export const money = (n: number, freeLabel?: string) =>
  n === 0 && freeLabel ? freeLabel : '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

const minorDigits = (currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** The API counts money in whole minor units, such as paise. People type and read rupees. */
export const toMajor = (amount: number, currency: string) => amount / 10 ** minorDigits(currency);
export const toMinor = (value: number, currency: string) => Math.round(value * 10 ** minorDigits(currency));

export const formatMoney = ({ amount, currency }: { amount: number; currency: string }, freeLabel?: string) => {
  if (amount === 0 && freeLabel) return freeLabel;
  const value = toMajor(amount, currency);
  const digits = Number.isInteger(value) ? 0 : minorDigits(currency);
  return value.toLocaleString(currency === 'INR' ? 'en-IN' : undefined, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
};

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

/** Every zone the browser knows, always including the given ones */
export const timeZones = (...include: string[]) => {
  const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone').map(currentZoneName) : ['UTC'];
  return [...new Set([...include, ...all])].sort();
};

export const PHONE = /^\+[1-9][0-9]{7,14}$/;

/** Turns what people type into the international form. A 10-digit Indian mobile number gets +91. */
export const normalisePhone = (value: string) => {
  const digits = value.replace(/[\s().-]/g, '').replace(/^00/, '+');
  const local = digits.replace(/^0/, '');
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : digits;
};

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD (used as a map key and query param) */
export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Local calendar month as YYYY-MM */
export const toMonthKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
