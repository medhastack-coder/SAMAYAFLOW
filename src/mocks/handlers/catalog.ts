import type { Service } from '@/types/domain';
import { bookingLinks, intakeForm, pageSettings, services, team } from '../db';
import { HttpError, route } from '../router';
import { requireRole } from './auth';

const MANAGERS = ['owner', 'admin'] as const;

const findService = (id: string) => {
  const s = services.find((x) => x.id === id);
  if (!s) throw new HttpError(404, 'Service not found');
  return s;
};

// ---------- Services ----------
route('GET', '/services', (req) => {
  requireRole(req, ...MANAGERS, 'staff');
  return services.map((s) => ({ ...s, providerIds: team.filter((t) => t.services.includes(s.id)).map((t) => t.id) }));
});

route('POST', '/services', (req) => {
  requireRole(req, ...MANAGERS);
  const b = req.body;
  if (!b.name?.trim()) throw new HttpError(422, 'Give the service a name.', { name: 'Required' });
  const s: Service = {
    id: 's' + Date.now(),
    icon: 'star',
    bookings: 0,
    active: true,
    durations: [b.duration],
    mode: b.type === 'group' ? 'group' : b.location.includes('Meet') || b.location === 'Zoom' ? 'online' : 'in-person',
    capacity: b.type === 'group' ? 10 : undefined,
    ...b,
  };
  services.push(s);
  return s;
});

route('PUT', '/services/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const s = findService(req.params.id);
  Object.assign(s, req.body, { durations: [req.body.duration ?? s.duration] });
  return s;
});

route('PATCH', '/services/:id/active', (req) => {
  requireRole(req, ...MANAGERS);
  const s = findService(req.params.id);
  s.active = Boolean(req.body.active);
  return s;
});

route('POST', '/services/:id/duplicate', (req) => {
  requireRole(req, ...MANAGERS);
  const s = findService(req.params.id);
  const copy = { ...s, id: 's' + Date.now(), name: `${s.name} (copy)`, bookings: 0 };
  services.push(copy);
  return copy;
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
