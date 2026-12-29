import type { CatalogService, ServiceInput } from '@/features/services/api';
import { bookingLinks, intakeForm, locations, pageSettings, serviceDetails, services, team } from '../db';
import { HttpError, route } from '../router';
import { requireRole } from './auth';

const MANAGERS = ['owner', 'admin'] as const;

const CURRENCY = 'USD';

/** The older demo record in the shape of the API contract */
const asCatalog = (s: (typeof services)[number]): CatalogService => ({
  name: s.name,
  description: s.description,
  type: s.type,
  mode: s.mode === 'online' ? 'online' : 'in_person',
  meetingDetails: null,
  color: s.color,
  icon: s.icon,
  durations: s.durations.map((minutes) => ({ minutes, price: { amount: Math.round((s.priceByDuration?.[minutes] ?? s.price) * 100), currency: CURRENCY }, isDefault: minutes === s.duration })),
  bufferBeforeMinutes: 0,
  bufferAfterMinutes: 10,
  minNoticeMinutes: 120,
  maxAdvanceDays: 60,
  slotIntervalMinutes: 30,
  requiresApproval: false,
  allowReschedule: true,
  maxReschedules: 3,
  changeCutoffHours: 24,
  locationIds: s.mode === 'online' ? [] : [locations[0].id],
  ...serviceDetails[s.id],
  providerIds: team.filter((t) => t.services.includes(s.id)).map((t) => t.id),
  id: s.id,
  active: s.active,
  archived: serviceDetails[s.id]?.archived ?? false,
});

const findService = (id: string) => {
  const s = services.find((x) => x.id === id && !serviceDetails[id]?.archived);
  if (!s) throw new HttpError(404, 'We could not find that.');
  return s;
};

function applyInput(s: (typeof services)[number], input: ServiceInput) {
  if (!input.name?.trim()) throw new HttpError(422, 'Please correct the highlighted fields.', { name: 'Give the service a name' });
  const main = input.durations.find((d) => d.isDefault) ?? input.durations[0];
  Object.assign(s, {
    name: input.name,
    description: input.description ?? '',
    color: input.color,
    icon: input.icon,
    duration: main.minutes,
    durations: input.durations.map((d) => d.minutes),
    price: main.price.amount / 100,
    priceByDuration: Object.fromEntries(input.durations.map((d) => [d.minutes, d.price.amount / 100])),
    mode: s.type === 'group' ? 'group' : input.mode === 'in_person' ? 'in-person' : 'online',
    location: input.mode === 'in_person' ? (locations.find((l) => input.locationIds.includes(l.id))?.name ?? 'In person') : input.mode === 'online' ? 'Online' : 'Phone call',
  });
  serviceDetails[s.id] = { ...input };
  team.forEach((t) => {
    t.services = [...t.services.filter((x) => x !== s.id), ...(input.providerIds.includes(t.id) ? [s.id] : [])];
  });
  return { data: asCatalog(s) };
}

const blankService = (): (typeof services)[number] => ({ id: 's' + Date.now(), name: '', description: '', duration: 60, durations: [60], price: 0, type: 'one', location: '', mode: 'in-person', color: '', icon: 'star', bookings: 0, active: true });

// ---------- Services ----------
route('GET', '/services', (req) => {
  requireRole(req, ...MANAGERS, 'staff');
  return { data: services.map(asCatalog).filter((s) => !s.archived) };
});

route('POST', '/services', (req) => {
  requireRole(req, ...MANAGERS);
  const s = blankService();
  const saved = applyInput(s, req.body);
  services.push(s);
  return saved;
});

route('PUT', '/services/:id', (req) => {
  requireRole(req, ...MANAGERS);
  return applyInput(findService(req.params.id), req.body);
});

route('PATCH', '/services/:id/active', (req) => {
  requireRole(req, ...MANAGERS);
  const s = findService(req.params.id);
  s.active = Boolean(req.body.active);
  return { data: asCatalog(s) };
});

route('POST', '/services/:id/duplicate', (req) => {
  requireRole(req, ...MANAGERS);
  const from = asCatalog(findService(req.params.id));
  const s = { ...blankService(), type: from.type, active: false };
  services.push(s);
  return applyInput(s, { ...from, name: `Copy of ${from.name}` });
});

route('POST', '/services/:id/archive', (req) => {
  requireRole(req, ...MANAGERS);
  const s = findService(req.params.id);
  s.active = false;
  serviceDetails[s.id] = { ...serviceDetails[s.id], archived: true };
});

// ---------- Locations ----------
const findLocation = (id: string) => {
  const l = locations.find((x) => x.id === id && !x.archived);
  if (!l) throw new HttpError(404, 'We could not find that.');
  return l;
};

route('GET', '/locations', (req) => {
  requireRole(req, ...MANAGERS, 'staff');
  return { data: locations.filter((l) => !l.archived) };
});

route('POST', '/locations', (req) => {
  requireRole(req, ...MANAGERS);
  const l = { address: null, ...req.body, id: 'l' + Date.now(), archived: false };
  locations.push(l);
  return { data: l };
});

route('PUT', '/locations/:id', (req) => {
  requireRole(req, ...MANAGERS);
  return { data: Object.assign(findLocation(req.params.id), req.body) };
});

route('POST', '/locations/:id/archive', (req) => {
  requireRole(req, ...MANAGERS);
  const l = findLocation(req.params.id);
  const others = locations.filter((x) => !x.archived && x.id !== l.id).map((x) => x.id);
  if (!others.length) throw new HttpError(409, 'You need at least one location.');
  const stranded = services.map(asCatalog).filter((s) => !s.archived && s.locationIds.includes(l.id) && !s.locationIds.some((id) => others.includes(id)));
  if (stranded.length) throw new HttpError(409, `Give these services another location first: ${stranded.map((s) => s.name).join(', ')}.`);
  l.archived = true;
});

// ---------- Booking forms ----------
route('GET', '/forms/intake', (req) => {
  requireRole(req, ...MANAGERS);
  return intakeForm;
});

route('PUT', '/forms/intake', (req) => {
  requireRole(req, ...MANAGERS);
  intakeForm.splice(0, intakeForm.length, ...req.body);
  return intakeForm;
});

route('GET', '/forms/routing-rules', (req) => {
  requireRole(req, ...MANAGERS);
  return [
    { id: 'r1', conditions: [['Focus areas', 'contains', 'Back'], ['First visit', 'is', 'Yes']], join: 'AND', target: 'Physiotherapy Assessment' },
    { id: 'r2', conditions: [['Budget', 'is under', '$50']], join: '', target: 'Virtual Wellness Consult' },
    { id: 'r3', conditions: [['Company size', 'is', '20+'], ['Request', 'is', 'Corporate']], join: 'OR', target: 'aurawellness.com/corporate' },
  ];
});

// ---------- Booking pages ----------
route('GET', '/pages/settings', (req) => {
  requireRole(req, ...MANAGERS);
  return pageSettings;
});

route('PUT', '/pages/settings', (req) => {
  requireRole(req, ...MANAGERS);
  Object.assign(pageSettings, req.body);
  return pageSettings;
});

route('GET', '/pages/links', (req) => {
  requireRole(req, ...MANAGERS);
  return bookingLinks;
});

route('POST', '/pages/links', (req) => {
  requireRole(req, ...MANAGERS);
  const link = { id: 'l' + Date.now(), name: 'One-time link', url: 'book.aurawellness.com/x/' + Math.random().toString(36).slice(2, 10), kind: 'Single use' };
  bookingLinks.push(link);
  return link;
});
