import type { Hold, ManagedBooking, PublicPage } from '@/features/booking/api';
import { dateKeyIn } from '@/features/booking/time';
import { locations, pageSettings, services, settings, team } from '../db';
import { HttpError, route, type MockRequest } from '../router';
import { asCatalog } from './catalog';

const ZONE = 'America/Los_Angeles';
const MAX_DAYS = 60;
const MAX_MOVES = 3;
const CUTOFF = 24 * 3600e3;
const HOLD_TIME = 10 * 60e3;

const taken = () => new HttpError(409, 'Someone just took this time. Please choose another.', undefined, 'slot_unavailable');

function publicPage(slug: string): PublicPage {
  if (slug !== pageSettings.slug || !pageSettings.published) throw new HttpError(404, 'This booking page does not exist.');
  const open = services.map(asCatalog).filter((s) => s.active && !s.archived);
  const accepting = team.filter((t) => t.accepting);
  const { name, address, phone, website } = settings.workspace;
  return {
    ...pageSettings,
    name,
    address,
    phone,
    website,
    timeZone: ZONE,
    currency: 'USD',
    termsVersion: 'demo',
    services: open.map(({ id, name, description, mode, color, icon, durations, requiresApproval, providerIds, locationIds }) => ({
      id,
      name,
      description,
      mode,
      color,
      icon,
      durations,
      requiresApproval,
      providerIds: providerIds.filter((p) => accepting.some((t) => t.id === p)),
      locationIds,
    })),
    providers: accepting.map((t) => ({ id: t.id, name: t.name, title: t.role, locationIds: [locations[0].id] })),
    locations: locations.filter((l) => !l.archived).map(({ id, name, address, timeZone }) => ({ id, name, address, timeZone })),
  };
}

const seeded = (n: number) => {
  const x = Math.sin(n) * 10000;
  return x - Math.floor(x);
};

/** The instant of a wall-clock time in the studio's zone */
function studioTime(dateKey: string, minutes: number) {
  const utc = Date.parse(`${dateKey}T00:00:00Z`) + minutes * 60e3;
  const wall = new Date(new Date(utc).toLocaleString('en-US', { timeZone: ZONE }) + ' UTC').getTime();
  return new Date(utc + (utc - wall));
}

/** Opening hours, a lunch break, two hours' notice, days off and (seeded random) existing bookings */
function freeStarts(serviceId: string, providerIds: string[], minutes: number, from: string, to: string, zone: string) {
  const starts = new Map<string, string>();
  const now = Date.now();
  for (let day = Date.parse(from) - 864e5; day <= Date.parse(to) + 864e5; day += 864e5) {
    const key = new Date(day).toISOString().slice(0, 10);
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0) continue;
    const [open, close] = weekday === 6 ? [10, 16] : [9, 20];
    for (let m = open * 60; m + minutes <= close * 60; m += 30) {
      if (m < 14 * 60 && m + minutes > 13 * 60) continue;
      const start = studioTime(key, m);
      if (start.getTime() < now + 2 * 3600e3 || start.getTime() > now + MAX_DAYS * 864e5) continue;
      const inZone = dateKeyIn(start.toISOString(), zone);
      if (inZone < from || inZone > to) continue;
      const who = providerIds.find((id) => !team.find((t) => t.id === id)?.daysOff.includes(weekday) && seeded(Number(key.slice(8)) * 100 + m + id.charCodeAt(1) * 7 + serviceId.charCodeAt(1)) <= 0.68);
      if (who) starts.set(start.toISOString(), who);
    }
  }
  return starts;
}

const asSlots = (starts: Map<string, string>, minutes: number) => ({
  data: [...starts.keys()].sort().map((startAt) => ({ startAt, endAt: new Date(Date.parse(startAt) + minutes * 60e3).toISOString() })),
});

function whoCan(page: PublicPage, serviceId: string, providerId?: string) {
  const service = page.services.find((s) => s.id === serviceId);
  if (!service || (providerId && !service.providerIds.includes(providerId))) throw new HttpError(404, 'We could not find that.');
  return { service, providerIds: providerId ? [providerId] : service.providerIds };
}

const providerAt = (serviceId: string, providerIds: string[], minutes: number, startAt: string) => {
  const day = dateKeyIn(startAt, ZONE);
  return freeStarts(serviceId, providerIds, minutes, day, day, ZONE).get(startAt);
};

route('GET', '/public/:slug', ({ params }) => ({ data: publicPage(params.slug) }));

route('GET', '/public/:slug/availability', ({ params, query: q }) => {
  const { providerIds } = whoCan(publicPage(params.slug), q.serviceId, q.providerId);
  const minutes = Number(q.durationMinutes);
  return asSlots(freeStarts(q.serviceId, providerIds, minutes, q.from, q.to, q.timeZone), minutes);
});

const holds = new Map<string, Hold & { serviceId: string; minutes: number; autoAssigned: boolean }>();

route('POST', '/public/:slug/holds', ({ params, body }) => {
  const { providerIds } = whoCan(publicPage(params.slug), body.serviceId, body.providerId);
  const provider = team.find((t) => t.id === providerAt(body.serviceId, providerIds, body.durationMinutes, body.startAt));
  if (!provider) throw taken();
  if (body.replaces) holds.delete(body.replaces.holdId);
  const hold: Hold = {
    holdId: crypto.randomUUID(),
    holdToken: 'demo',
    expiresAt: new Date(Date.now() + HOLD_TIME).toISOString(),
    startAt: body.startAt,
    provider: { id: provider.id, name: provider.name },
  };
  holds.set(hold.holdId, { ...hold, serviceId: body.serviceId, minutes: body.durationMinutes, autoAssigned: !body.providerId });
  return { data: hold };
});

// ---------- The customer's private link ----------
type DemoManaged = Omit<ManagedBooking, 'canCancel' | 'canReschedule' | 'changeDeadline'> & { serviceId: string; providerId: string };

/** Kept in the browser, so a demo link still opens in another tab or after a reload */
const STORE = 'mock-managed-bookings';
const stored = (): Record<string, DemoManaged> => JSON.parse(localStorage.getItem(STORE) ?? '{}');
const store = (token: string, booking: DemoManaged) => localStorage.setItem(STORE, JSON.stringify({ ...stored(), [token]: booking }));

function asManaged({ serviceId: _s, providerId: _p, ...b }: DemoManaged): { data: ManagedBooking } {
  const open = b.status === 'pending' || b.status === 'confirmed';
  const deadline = Date.parse(b.startAt) - CUTOFF;
  const inTime = open && Date.now() < deadline;
  return { data: { ...b, canCancel: inTime, canReschedule: inTime && b.reschedulesLeft > 0, changeDeadline: open ? new Date(deadline).toISOString() : null } };
}

function managed({ manageToken }: MockRequest) {
  const booking = manageToken && stored()[manageToken];
  if (!booking) throw new HttpError(401, 'This link does not work.', undefined, 'invalid_link');
  return { token: manageToken, booking, minutes: (Date.parse(booking.endAt) - Date.parse(booking.startAt)) / 60e3 };
}

route('POST', '/public/:slug/bookings', ({ params, body }) => {
  const page = publicPage(params.slug);
  const hold = holds.get(body.holdId);
  if (!hold) throw new HttpError(409, 'Your held time has ended. Please choose a time again.', undefined, 'hold_expired');
  holds.delete(body.holdId);
  const { service } = whoCan(page, hold.serviceId);
  const place = page.locations.find((l) => service.locationIds.includes(l.id));
  const booking: DemoManaged = {
    reference: 'AUR-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    status: service.requiresApproval ? 'pending' : 'confirmed',
    startAt: hold.startAt,
    endAt: new Date(Date.parse(hold.startAt) + hold.minutes * 60e3).toISOString(),
    timeZone: ZONE,
    serviceName: service.name,
    providerName: hold.provider.name,
    autoAssigned: hold.autoAssigned,
    location: place ? { name: place.name, address: place.address } : null,
    meetingDetails: null,
    price: service.durations.find((d) => d.minutes === hold.minutes)!.price,
    businessName: page.name,
    businessSlug: page.slug,
    reschedulesLeft: MAX_MOVES,
    serviceId: service.id,
    providerId: hold.provider.id,
  };
  const manageToken = 'demo-' + crypto.randomUUID();
  store(manageToken, booking);
  return { data: { ...asManaged(booking).data, manageToken } };
});

route('GET', '/public-manage', (req) => asManaged(managed(req).booking));

route('GET', '/public-manage/availability', (req) => {
  const { booking, minutes } = managed(req);
  const { from, to, timeZone } = req.query;
  const starts = freeStarts(booking.serviceId, [booking.providerId], minutes, from, to, timeZone);
  starts.delete(booking.startAt);
  return asSlots(starts, minutes);
});

route('POST', '/public-manage/cancel', (req) => {
  const { token, booking } = managed(req);
  const after: DemoManaged = { ...booking, status: 'cancelled' };
  store(token, after);
  return asManaged(after);
});

route('POST', '/public-manage/reschedule', (req) => {
  const { token, booking, minutes } = managed(req);
  const { startAt } = req.body;
  if (!providerAt(booking.serviceId, [booking.providerId], minutes, startAt)) throw taken();
  const after: DemoManaged = { ...booking, startAt, endAt: new Date(Date.parse(startAt) + minutes * 60e3).toISOString(), reschedulesLeft: booking.reschedulesLeft - 1 };
  store(token, after);
  return asManaged(after);
});
