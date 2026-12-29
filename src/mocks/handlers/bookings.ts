import type { Booking, BookingAction, BookingDetail, BookingEvent } from '@/features/bookings/api';
import type { DashboardSummary } from '@/features/dashboard/api';
import { sameDay, toDateKey } from '@/lib/format';
import type { BookingStatus } from '@/types/domain';
import { bookings, customers, locations, services, team, workspaces, type DemoBooking } from '../db';
import { HttpError, route, type MockRequest } from '../router';
import { requireRole, roleFromToken, scopedMemberId } from './auth';

const STAFF = ['owner', 'admin', 'staff'] as const;
const MANAGERS = ['owner', 'admin'] as const;
const TABS = ['upcoming', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'noshow', 'all'] as const;
const OPEN: BookingStatus[] = ['pending', 'confirmed'];

const ahead = (b: DemoBooking) => new Date(b.start) > new Date();
const matchTab = (b: DemoBooking, tab: string) => {
  if (tab === 'upcoming') return ahead(b) && OPEN.includes(b.status);
  if (tab === 'pending') return ahead(b) && b.status === 'pending';
  return tab === 'all' || b.status === tab;
};

function allowedActions(b: DemoBooking, manage: boolean): BookingAction[] {
  const out: BookingAction[] = [];
  if (manage && b.status === 'pending' && ahead(b)) out.push('approve', 'reject');
  if (!ahead(b) && ['confirmed', 'noshow'].includes(b.status)) out.push('complete');
  if (!ahead(b) && ['confirmed', 'completed'].includes(b.status)) out.push('noshow');
  if (manage && OPEN.includes(b.status)) out.push('cancel');
  if (manage && OPEN.includes(b.status) && ahead(b)) out.push('reschedule', 'reassign');
  if (manage && ['paid', 'unpaid'].includes(b.paid) && ['confirmed', 'completed', 'noshow'].includes(b.status)) out.push('record_payment');
  return out;
}

/** The older demo record in the shape of the API contract */
const asBooking = (b: DemoBooking, manage: boolean): Booking => ({
  id: b.id,
  reference: b.id,
  status: b.status,
  paymentStatus: b.paid,
  startAt: b.start,
  endAt: b.end,
  timeZone: workspaces[0].timeZone,
  durationMinutes: (Date.parse(b.end) - Date.parse(b.start)) / 6e4,
  service: { id: b.service.id, name: b.service.name, color: b.service.color, icon: b.service.icon },
  provider: b.provider,
  location: services.find((s) => s.id === b.service.id)?.mode === 'online' ? null : { id: locations[0].id, name: locations[0].name, address: locations[0].address },
  customer: { ...b.customer, email: b.customer.email.includes('@') ? b.customer.email : null, phone: b.customer.phone === '—' ? null : b.customer.phone },
  guests: [],
  price: { amount: Math.round(b.amount * 100), currency: workspaces[0].currency },
  customerNotes: null,
  internalNotes: b.notes || null,
  source: b.events[0].type === 'created' ? 'staff' : 'booking_page',
  autoAssigned: false,
  allowedActions: allowedActions(b, manage),
});

const managing = (req: MockRequest) => roleFromToken(req.token) !== 'staff';
const detail = (b: DemoBooking, req: MockRequest): { data: BookingDetail } => ({ data: { ...asBooking(b, managing(req)), events: b.events } });

function findBooking(req: MockRequest) {
  const member = scopedMemberId(req);
  const b = bookings.find((x) => x.id === req.params.id && (!member || x.provider.id === member));
  if (!b) throw new HttpError(404, 'We could not find that.');
  return b;
}

const record = (b: DemoBooking, type: string, fromStatus: string | null, data: BookingEvent['data'] = null) =>
  b.events.push({ type, fromStatus, toStatus: b.status, actor: { type: 'user', name: 'Alex Morgan' }, data, at: new Date().toISOString() });

const taken = (providerId: string, start: Date, end: Date, ignore?: string) =>
  bookings.some((b) => b.id !== ignore && b.provider.id === providerId && OPEN.includes(b.status) && new Date(b.start) < end && new Date(b.end) > start);

const refuseOverlap = (...args: Parameters<typeof taken>) => {
  if (taken(...args)) throw new HttpError(409, 'This time was just taken. Please choose another.');
};

const inOrder = () => bookings.sort((a, z) => a.start.localeCompare(z.start));

route('GET', '/bookings', (req) => {
  requireRole(req, ...STAFF);
  const { q = '', page = '1', perPage = '25', sort } = req.query;
  const filter = (name: string) => req.query[`filter[${name}]`];
  const member = scopedMemberId(req);
  const providers = filter('providerId')?.split(',');
  const [from, to, customerId] = [filter('from'), filter('to'), filter('customerId')];
  const scoped = bookings.filter(
    (b) =>
      (!member || b.provider.id === member) &&
      (!providers || providers.includes(b.provider.id)) &&
      (!customerId || b.customer.id === customerId) &&
      (!from || b.start >= from) &&
      (!to || b.start < to) &&
      `${b.customer.name} ${b.customer.email} ${b.service.name} ${b.id} ${b.provider.name}`.toLowerCase().includes(q.toLowerCase()),
  );
  const counts = Object.fromEntries(TABS.map((t) => [t, scoped.filter((b) => matchTab(b, t)).length]));
  const list = scoped.filter((b) => matchTab(b, filter('tab') ?? 'all'));
  if (sort === '-startAt') list.reverse();
  const [p, size] = [Number(page), Number(perPage)];
  return { data: list.slice((p - 1) * size, p * size).map((b) => asBooking(b, managing(req))), meta: { page: p, perPage: size, total: list.length, counts } };
});

route('GET', '/bookings/:id', (req) => {
  requireRole(req, ...STAFF);
  return detail(findBooking(req), req);
});

route('POST', '/bookings', (req) => {
  requireRole(req, ...MANAGERS);
  const { customerId, customer, serviceId, providerId, durationMinutes, startAt, status, internalNotes } = req.body;
  const s = services.find((x) => x.id === serviceId);
  const p = team.find((x) => x.id === providerId);
  if (!s || !p) throw new HttpError(422, 'Choose a service and a provider.');
  const start = new Date(startAt);
  const end = new Date(start.getTime() + durationMinutes * 60e3);
  refuseOverlap(p.id, start, end);
  let c = customers.find((x) => x.id === customerId || (customer?.email && x.email.toLowerCase() === customer.email.toLowerCase()));
  if (!c) {
    c = { id: 'c' + Date.now(), name: customer.name, email: customer.email ?? '—', phone: customer.phone ?? '—', visits: 0, spent: 0, source: 'staff', tags: [], since: new Date().toISOString() };
    customers.push(c);
  }
  const price = s.priceByDuration?.[durationMinutes] ?? s.price;
  const b: DemoBooking = {
    id: 'BK-' + (24100 + bookings.length),
    service: { id: s.id, name: s.name, color: s.color, duration: durationMinutes, location: s.location, price, icon: s.icon },
    provider: { id: p.id, name: p.name },
    customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
    start: start.toISOString(),
    end: end.toISOString(),
    status,
    paid: price ? 'unpaid' : 'free',
    amount: price,
    notes: internalNotes ?? '',
    events: [],
  };
  record(b, 'created', null);
  bookings.push(b);
  inOrder();
  return detail(b, req);
});

route('PATCH', '/bookings/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const b = findBooking(req);
  b.notes = req.body.internalNotes ?? '';
  record(b, 'notes_changed', b.status);
  return detail(b, req);
});

route('PATCH', '/bookings/:id/status', (req) => {
  requireRole(req, ...STAFF);
  const b = findBooking(req);
  const status = req.body.status as BookingStatus;
  if (scopedMemberId(req) && !['completed', 'noshow'].includes(status)) throw new HttpError(403, 'Only managers can change this status.');
  const from = b.status;
  b.status = status;
  record(b, status, from);
  return detail(b, req);
});

route('POST', '/bookings/:id/reschedule', (req) => {
  requireRole(req, ...MANAGERS);
  const b = findBooking(req);
  const p = team.find((t) => t.id === (req.body.providerId ?? b.provider.id));
  if (!p) throw new HttpError(422, 'Choose an available provider.');
  const start = new Date(req.body.startAt);
  const end = new Date(start.getTime() + Date.parse(b.end) - Date.parse(b.start));
  refuseOverlap(p.id, start, end, b.id);
  const data = { from: { startAt: b.start }, to: { startAt: start.toISOString() } };
  const moved = start.getTime() !== Date.parse(b.start);
  Object.assign(b, { provider: { id: p.id, name: p.name }, start: start.toISOString(), end: end.toISOString() });
  record(b, moved ? 'rescheduled' : 'reassigned', b.status, data);
  inOrder();
  return detail(b, req);
});

route('PUT', '/bookings/:id/venue-payment', (req) => {
  requireRole(req, ...MANAGERS);
  const b = findBooking(req);
  const { received, method, reference } = req.body;
  b.paid = received ? 'paid' : 'unpaid';
  record(b, received ? 'payment_received' : 'payment_undone', b.status, received ? { method, reference } : null);
  return detail(b, req);
});

route('GET', '/staff-availability', (req) => {
  requireRole(req, ...MANAGERS);
  const { providerId, durationMinutes, from, excludeBookingId } = req.query;
  const out: { startAt: string; endAt: string }[] = [];
  for (let minute = 9 * 60; minute + Number(durationMinutes) <= 18 * 60; minute += 30) {
    const start = new Date(`${from}T00:00:00`);
    start.setMinutes(minute);
    const end = new Date(start.getTime() + Number(durationMinutes) * 60e3);
    if (start > new Date() && !taken(providerId, start, end, excludeBookingId)) out.push({ startAt: start.toISOString(), endAt: end.toISOString() });
  }
  return { data: out };
});

route('GET', '/dashboard/summary', (req): { data: DashboardSummary } => {
  requireRole(req, ...MANAGERS);
  const now = new Date();
  const month = bookings.filter((b) => new Date(b.start).getMonth() === now.getMonth() && new Date(b.start).getFullYear() === now.getFullYear());
  const count = (s: BookingStatus) => month.filter((b) => b.status === s).length;
  const [done, missed] = [count('completed'), count('noshow')];
  return {
    data: {
      today: bookings.filter((b) => sameDay(b.start, now) && !['cancelled', 'rejected'].includes(b.status)).map((b) => asBooking(b, true)),
      upcoming: bookings.filter((b) => matchTab(b, 'upcoming')).slice(0, 6).map((b) => asBooking(b, true)),
      statusCounts: Object.fromEntries((['confirmed', 'pending', 'completed', 'cancelled', 'noshow', 'rejected'] as BookingStatus[]).map((s) => [s, count(s)])),
      newCustomers: customers.filter((c) => c.since.slice(0, 7) === now.toISOString().slice(0, 7)).length,
      noShowRate: done + missed ? missed / (done + missed) : null,
      periodStart: toDateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
      periodEnd: toDateKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    },
  };
});
