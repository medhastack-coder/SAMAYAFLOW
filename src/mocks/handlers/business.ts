import type { CustomerInput, CustomerRecord } from '@/features/customers/api';
import type { Person } from '@/features/team/api';
import type { Customer } from '@/types/domain';
import { availability, bookings, customers, locations, notifications, otherPeople, personDetails, settings, team } from '../db';
import { HttpError, route } from '../router';
import { requireRole, scopedMemberId } from './auth';

const STAFF = ['owner', 'admin', 'staff'] as const;
const MANAGERS = ['owner', 'admin'] as const;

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
