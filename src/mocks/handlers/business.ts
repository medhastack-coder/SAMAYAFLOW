import type { CustomerInput, CustomerRecord } from '@/features/customers/api';
import type { Person } from '@/features/team/api';
import type { Booking, BookingStatus, Customer } from '@/types/domain';
import { sameDay } from '@/lib/format';
import { availability, bookings, customers, locations, notifications, otherPeople, personDetails, services, settings, statusLabel, team } from '../db';
import { HttpError, route } from '../router';
import { requireRole, scopedMemberId } from './auth';

const STAFF = ['owner', 'admin', 'staff'] as const;
const MANAGERS = ['owner', 'admin'] as const;

export const BOOKING_TABS = ['upcoming', 'pending', 'confirmed', 'completed', 'cancelled', 'noshow', 'all'] as const;

const matchTab = (b: Booking, tab: string) => {
  if (tab === 'upcoming') return new Date(b.start) > new Date() && ['confirmed', 'pending'].includes(b.status);
  return tab === 'all' || b.status === tab;
};

const findBooking = (id: string) => {
  const b = bookings.find((x) => x.id === id);
  if (!b) throw new HttpError(404, 'Booking not found');
  return b;
};

// ---------- Bookings ----------
route('GET', '/bookings', (req) => {
  requireRole(req, ...STAFF);
  const { tab = 'all', q = '', from, to, providerIds, customerId, page, perPage } = req.query;
  const member = scopedMemberId(req);
  const providers = providerIds ? providerIds.split(',') : null;
  const scoped = bookings.filter(
    (b) =>
      (!member || b.provider.id === member) &&
      (!providers || providers.includes(b.provider.id)) &&
      (!customerId || b.customer.id === customerId) &&
      (!from || b.start >= from) &&
      (!to || b.start < to) &&
      (!q || `${b.customer.name} ${b.service.name} ${b.id} ${b.provider.name}`.toLowerCase().includes(q.toLowerCase())),
  );
  const counts = Object.fromEntries(BOOKING_TABS.map((t) => [t, scoped.filter((b) => matchTab(b, t)).length]));
  const list = scoped.filter((b) => matchTab(b, tab));
  const size = perPage ? Number(perPage) : list.length || 1;
  const p = page ? Number(page) : 0;
  return { data: list.slice(p * size, p * size + size), total: list.length, counts };
});

route('GET', '/bookings/:id', (req) => {
  requireRole(req, ...STAFF);
  const b = findBooking(req.params.id);
  const member = scopedMemberId(req);
  if (member && b.provider.id !== member) throw new HttpError(403, 'This booking is assigned to someone else.');
  return b;
});

route('PATCH', '/bookings/:id/status', (req) => {
  requireRole(req, ...STAFF);
  const b = findBooking(req.params.id);
  const status = req.body.status as BookingStatus;
  if (scopedMemberId(req) && !['completed', 'noshow'].includes(status)) throw new HttpError(403, 'Only managers can change this status.');
  b.status = status;
  if (status === 'cancelled' && b.paid === 'paid') b.paid = 'refunded';
  b.history.push({ label: statusLabel(status), at: new Date().toISOString() });
  return b;
});

route('PATCH', '/bookings/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const b = findBooking(req.params.id);
  if (req.body.providerId) {
    const p = team.find((t) => t.id === req.body.providerId);
    if (!p) throw new HttpError(422, 'Unknown provider');
    b.provider = { id: p.id, name: p.name };
    b.history.push({ label: `Reassigned to ${p.name}`, at: new Date().toISOString() });
  }
  if (typeof req.body.notes === 'string') b.notes = req.body.notes;
  return b;
});

route('POST', '/bookings', (req) => {
  requireRole(req, ...MANAGERS);
  const { customerName, serviceId, providerId, status, start, note } = req.body;
  const s = services.find((x) => x.id === serviceId);
  const p = team.find((x) => x.id === providerId);
  if (!s || !p) throw new HttpError(422, 'Choose a service and a provider.');
  const startD = new Date(start);
  const endD = new Date(startD.getTime() + s.duration * 60e3);
  // The real API runs this overlap check inside a locked transaction
  const clash = bookings.find(
    (b) => b.provider.id === p.id && !['cancelled', 'rejected'].includes(b.status) && new Date(b.start) < endD && new Date(b.end) > startD,
  );
  if (clash) {
    const t = new Date(clash.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    throw new HttpError(409, `${p.name} is already booked at ${t}. Pick another time.`);
  }
  let c = customers.find((x) => x.name.toLowerCase() === String(customerName).toLowerCase());
  if (!c) {
    c = { id: 'c' + Date.now(), name: customerName, email: '—', phone: '—', visits: 0, spent: 0, source: 'Manual', tags: ['New'], since: new Date().toISOString() };
    customers.push(c);
  }
  const b: Booking = {
    id: 'BK-' + (24100 + bookings.length),
    service: { id: s.id, name: s.name, color: s.color, duration: s.duration, location: s.location, price: s.price, icon: s.icon },
    provider: { id: p.id, name: p.name },
    customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
    start: startD.toISOString(),
    end: endD.toISOString(),
    status,
    paid: s.price ? 'unpaid' : 'free',
    amount: s.price,
    notes: note ?? '',
    answers: { Source: 'Manual booking' },
    history: [{ label: 'Created by staff', at: new Date().toISOString() }],
  };
  bookings.push(b);
  bookings.sort((a, z) => a.start.localeCompare(z.start));
  return b;
});

// ---------- Dashboard ----------
route('GET', '/dashboard/summary', (req) => {
  requireRole(req, ...MANAGERS);
  const now = new Date();
  const statusCounts = Object.fromEntries(
    (['confirmed', 'pending', 'completed', 'cancelled', 'noshow', 'rejected'] as BookingStatus[]).map((s) => [s, bookings.filter((b) => b.status === s).length]),
  );
  return {
    totalBookings: bookings.length,
    revenue: bookings.filter((b) => b.paid === 'paid').reduce((s, b) => s + b.amount, 0),
    newCustomers: 38,
    noShowRate: 3.2,
    pending: statusCounts.pending,
    statusCounts,
    today: bookings.filter((b) => sameDay(b.start, now) && b.status !== 'cancelled'),
    upcoming: bookings.filter((b) => new Date(b.start) > now && ['confirmed', 'pending'].includes(b.status)).slice(0, 6),
    team: team.map((t) => ({ id: t.id, name: t.name, utilization: t.utilization })),
  };
});

route('GET', '/analytics/revenue', (req) => {
  requireRole(req, ...MANAGERS);
  const range = req.query.range ?? '12w';
  const series = {
    '12w': { labels: Array.from({ length: 12 }, (_, i) => `W${i + 1}`), revenue: [2.1, 2.6, 2.4, 3.1, 3.4, 3.0, 3.8, 4.2, 3.9, 4.6, 5.1, 5.6], bookings: [38, 44, 41, 52, 57, 49, 61, 68, 63, 72, 80, 86] },
    '6m': { labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], revenue: [11.2, 12.8, 13.1, 15.4, 16.9, 18.2], bookings: [190, 214, 226, 251, 270, 288] },
    '1y': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], revenue: [7.1, 7.4, 8.2, 8.8, 9.6, 10.4, 11.2, 12.8, 13.1, 15.4, 16.9, 18.2], bookings: [120, 128, 139, 148, 160, 171, 190, 214, 226, 251, 270, 288] },
  }[range];
  if (!series) throw new HttpError(422, 'Unknown range');
  return series.labels.map((label, i) => ({ label, revenue: Math.round(series.revenue[i] * 1000), bookings: series.bookings[i] }));
});

// ---------- Customers ----------
/** The older demo record in the shape of the API contract */
const asRecord = (c: Customer, member?: string): CustomerRecord => ({
  id: c.id,
  name: c.name,
  email: c.email.includes('@') ? c.email : null,
  phone: c.phone === '—' ? null : c.phone.replace(/\s/g, ''),
  timeZone: null,
  source: c.source,
  bookingCount: bookings.filter((b) => b.customer.id === c.id && (!member || b.provider.id === member)).length,
  createdAt: c.since,
});

function visibleCustomers(member?: string) {
  if (!member) return customers;
  const ids = new Set(bookings.filter((b) => b.provider.id === member).map((b) => b.customer.id));
  return customers.filter((c) => ids.has(c.id));
}

const findCustomer = (id: string, member?: string) => {
  const c = visibleCustomers(member).find((x) => x.id === id);
  if (!c) throw new HttpError(404, 'We could not find that.');
  return c;
};

function applyCustomer(c: Customer, { name, email, phone }: CustomerInput) {
  if (email && customers.some((x) => x.id !== c.id && x.email.toLowerCase() === email.toLowerCase()))
    throw new HttpError(422, 'Please correct the highlighted fields.', { email: 'Another customer already has this email address.' });
  return Object.assign(c, { name, email: email ?? '—', phone: phone ?? '—' });
}

route('GET', '/customers', (req) => {
  requireRole(req, ...STAFF);
  const { q = '', page = '1', perPage = '25' } = req.query;
  const member = scopedMemberId(req);
  const found = visibleCustomers(member)
    .filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const [p, size] = [Number(page), Number(perPage)];
  return { data: found.slice((p - 1) * size, p * size).map((c) => asRecord(c, member)), meta: { page: p, perPage: size, total: found.length } };
});

route('GET', '/customers/:id', (req) => {
  requireRole(req, ...STAFF);
  const member = scopedMemberId(req);
  return { data: asRecord(findCustomer(req.params.id, member), member) };
});

route('POST', '/customers', (req) => {
  requireRole(req, ...MANAGERS);
  const c = applyCustomer({ id: 'c' + Date.now(), name: '', email: '—', phone: '—', visits: 0, spent: 0, source: 'staff', tags: [], since: new Date().toISOString() }, req.body);
  customers.push(c);
  return { data: asRecord(c) };
});

route('PUT', '/customers/:id', (req) => {
  requireRole(req, ...MANAGERS);
  return { data: asRecord(applyCustomer(findCustomer(req.params.id), req.body)) };
});

route('POST', '/customers/:id/anonymise', (req) => {
  requireRole(req, ...MANAGERS);
  const c = findCustomer(req.params.id);
  const own = bookings.filter((b) => b.customer.id === c.id);
  if (own.some((b) => ['confirmed', 'pending'].includes(b.status) && new Date(b.end) > new Date())) throw new HttpError(409, 'This customer has upcoming bookings. Cancel them first.');
  own.forEach((b) => Object.assign(b, { customer: { ...b.customer, name: 'Deleted customer', email: '—', phone: '—' }, notes: '', answers: {} }));
  customers.splice(customers.indexOf(c), 1);
});

// ---------- Team ----------
/** The older demo record in the shape of the API contract */
const asPerson = (t: (typeof team)[number]): Person => ({
  id: t.id,
  name: t.name,
  title: t.role,
  email: t.email,
  phone: null,
  acceptingBookings: t.accepting,
  maxBookingsPerDay: null,
  locationIds: locations.filter((l) => !l.archived).map((l) => l.id),
  role: t.permission === 'Employee' ? 'staff' : 'admin',
  membershipStatus: 'active',
  ...personDetails[t.id],
  serviceIds: t.services,
  isProvider: !personDetails[t.id]?.archived,
});

const findProvider = (id: string) => {
  const t = team.find((x) => x.id === id);
  if (!t) throw new HttpError(404, 'We could not find that.');
  return t;
};

function applyPerson(t: (typeof team)[number], body: Partial<Person> & { archived?: boolean }) {
  const { name, title, email, acceptingBookings, serviceIds, ...details } = body;
  if (name !== undefined) t.name = name;
  if (title !== undefined) t.role = title ?? '';
  if (email !== undefined) t.email = email ?? '';
  if (acceptingBookings !== undefined) t.accepting = acceptingBookings;
  if (serviceIds) t.services = serviceIds;
  personDetails[t.id] = { ...personDetails[t.id], ...details };
  return { data: asPerson(t) };
}

route('GET', '/team', (req) => {
  const role = requireRole(req, ...STAFF);
  const people = team.map(asPerson).filter((p) => p.isProvider);
  return { data: role === 'staff' ? people.map((p) => ({ ...p, email: null, phone: null, role: null, membershipStatus: null })) : [...people, ...otherPeople] };
});

route('POST', '/team', (req) => {
  requireRole(req, ...MANAGERS);
  const { memberId, ...body } = req.body;
  const member = otherPeople.find((p) => p.id === memberId);
  if (member) otherPeople.splice(otherPeople.indexOf(member), 1);
  const t: (typeof team)[number] = { id: 'p' + Date.now(), name: '', role: '', email: member?.email ?? '', services: [], utilization: 0, rating: 0, accepting: true, permission: 'Employee', daysOff: [] };
  team.push(t);
  return applyPerson(t, { role: member?.role ?? null, membershipStatus: member?.membershipStatus ?? null, ...body });
});

route('PATCH', '/team/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const t = findProvider(req.params.id);
  const upcoming = bookings.filter((b) => b.provider.id === t.id && ['confirmed', 'pending'].includes(b.status) && new Date(b.end) > new Date()).length;
  if (req.body.archived && upcoming) {
    const message = `This person has ${upcoming} upcoming booking${upcoming === 1 ? '' : 's'}. Move or cancel ${upcoming === 1 ? 'it' : 'them'} first.`;
    throw new HttpError(422, message, { archived: message });
  }
  return applyPerson(t, req.body);
});

route('PUT', '/team/:id/membership', (req) => {
  requireRole(req, ...MANAGERS);
  const { role, status } = req.body;
  const other = otherPeople.find((p) => p.id === req.params.id);
  if (other?.role === 'owner') throw new HttpError(409, "The owner's role and access cannot be changed.");
  return other ? { data: Object.assign(other, { role, membershipStatus: status }) } : applyPerson(findProvider(req.params.id), { role, membershipStatus: status });
});

route('POST', '/team/invitations', (req) => {
  requireRole(req, ...MANAGERS);
  const { email, role, providerId } = req.body;
  if (team.some((t) => t.email === email && !providerId) || otherPeople.some((p) => p.email === email && p.membershipStatus !== 'invited'))
    throw new HttpError(422, 'That person is already on your team.', { email: 'That person is already on your team.' });
  if (providerId) applyPerson(findProvider(providerId), { role, membershipStatus: 'invited' });
  else otherPeople.push({ ...otherPeople[0], id: 'i' + Date.now(), name: email, title: null, email, phone: null, role, membershipStatus: 'invited', isProvider: false });
  return { data: { ok: true } };
});

route('GET', '/team/assignment-mode', (req) => {
  requireRole(req, ...MANAGERS);
  return { mode: settings.assignmentMode };
});

route('PUT', '/team/assignment-mode', (req) => {
  requireRole(req, ...MANAGERS);
  settings.assignmentMode = req.body.mode;
  return { mode: settings.assignmentMode };
});

// ---------- Availability ----------
const scheduleFor = (id: string) => availability[id] ?? { ...availability.workspace, overrides: [] };

route('GET', '/availability/:scope', (req) => {
  requireRole(req, ...STAFF);
  return { data: scheduleFor(scopedMemberId(req) ?? req.params.scope) };
});

route('PUT', '/availability/:scope', (req) => {
  requireRole(req, ...STAFF);
  const id = scopedMemberId(req) ?? req.params.scope;
  const follows = id !== 'workspace' && req.body.usesWorkspaceSchedule;
  availability[id] = { ...req.body, usesWorkspaceSchedule: id === 'workspace' || follows, rules: follows ? availability.workspace.rules : req.body.rules };
  return { data: { availability: availability[id], bookingsOutsideHours: [] } };
});

// ---------- Notifications ----------
route('GET', '/notifications', (req) => {
  requireRole(req, ...STAFF);
  return { items: notifications, unread: notifications.length > 0 };
});

route('POST', '/notifications/read', (req) => {
  requireRole(req, ...STAFF);
  notifications.splice(0);
  return { ok: true };
});
