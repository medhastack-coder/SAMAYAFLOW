import type { IconKey } from '@/types/domain';
import { addDays } from '@/lib/format';
import { HttpError, route, type MockRequest } from '../router';
import { roleFromToken } from './auth';

const at = (n: number, h: number, m = 0) => {
  const d = addDays(new Date(), n);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

type Status = 'confirmed' | 'pending' | 'completed' | 'cancelled';
const appointments: { id: string; service: string; provider: string; start: string; duration: number; price: number; usesPackage: boolean; status: Status; location: string; icon: IconKey; online: boolean }[] = [
  { id: 'AUR-7KQ2', service: 'Deep Tissue Massage', provider: 'Maya Chen', start: at(2, 10, 30), duration: 60, price: 95, usesPackage: false, status: 'confirmed', location: 'Studio · 221 Harbor St', icon: 'hand', online: false },
  { id: 'AUR-9PL1', service: 'Sunrise Yoga Flow', provider: 'Ana Souza', start: at(5, 7), duration: 60, price: 0, usesPackage: true, status: 'confirmed', location: 'Studio A', icon: 'sun', online: false },
  { id: 'AUR-3MX8', service: 'Physiotherapy Assessment', provider: 'Liam Carter', start: at(9, 15), duration: 45, price: 120, usesPackage: false, status: 'pending', location: 'Studio · Room 2', icon: 'activity', online: false },
  { id: 'AUR-1AB4', service: 'Signature Facial', provider: 'Noah Kim', start: at(-6, 11), duration: 50, price: 85, usesPackage: false, status: 'completed', location: 'Studio', icon: 'sparkles', online: false },
  { id: 'AUR-5TT0', service: 'Sunrise Yoga Flow', provider: 'Ana Souza', start: at(-12, 7), duration: 60, price: 0, usesPackage: true, status: 'completed', location: 'Studio A', icon: 'sun', online: false },
  { id: 'AUR-8HG3', service: 'Virtual Wellness Consult', provider: 'Maya Chen', start: at(-20, 16), duration: 20, price: 0, usesPackage: false, status: 'completed', location: 'Google Meet', icon: 'video', online: true },
  { id: 'AUR-2CC9', service: 'Deep Tissue Massage', provider: 'Maya Chen', start: at(-27, 18), duration: 60, price: 95, usesPackage: false, status: 'cancelled', location: 'Studio', icon: 'hand', online: false },
];

const profile = {
  name: 'Jordan Lee',
  email: 'jordan.lee@mail.com',
  phone: '+1 415 555 0134',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  reminders: { email: true, sms: true, whatsapp: false, marketing: false },
};

let subscriptionActive = true;

const requireCustomer = (req: MockRequest) => {
  if (roleFromToken(req.token) !== 'customer') throw new HttpError(401, 'Please sign in to the customer portal.');
};

const findAppt = (id: string) => {
  const a = appointments.find((x) => x.id === id);
  if (!a) throw new HttpError(404, 'Appointment not found');
  return a;
};

route('POST', '/portal/magic-link', ({ body }) => {
  if (!/^\S+@\S+\.\S+$/.test(body.email ?? '')) throw new HttpError(422, 'Enter a valid email address.');
  return { ok: true };
});

route('POST', '/portal/session', () => ({ token: 'mock.customer' }));

route('GET', '/portal/me', (req) => {
  requireCustomer(req);
  return profile;
});

route('PUT', '/portal/me', (req) => {
  requireCustomer(req);
  Object.assign(profile, req.body);
  return profile;
});

route('GET', '/portal/appointments', (req) => {
  requireCustomer(req);
  return appointments;
});

route('POST', '/portal/appointments/:id/cancel', (req) => {
  requireCustomer(req);
  const a = findAppt(req.params.id);
  if ((new Date(a.start).getTime() - Date.now()) / 36e5 < 24) throw new HttpError(422, 'Cancellation closes 24 hours before the appointment.');
  a.status = 'cancelled';
  return { appointment: a, refund: a.price > 0 };
});

route('GET', '/portal/appointments/:id/slots', (req) => {
  requireCustomer(req);
  findAppt(req.params.id);
  const day = new Date(`${req.query.date}T00:00:00`);
  return [9, 10, 11, 12, 14, 15, 16, 17].map((h, i) => {
    const t = new Date(day);
    t.setHours(h, i % 2 ? 30 : 0);
    return { start: t.toISOString(), taken: (day.getDate() * h) % 5 === 0 };
  });
});

route('POST', '/portal/appointments/:id/reschedule', (req) => {
  requireCustomer(req);
  const a = findAppt(req.params.id);
  a.start = req.body.start;
  return a;
});

route('GET', '/portal/summary', (req) => {
  requireCustomer(req);
  return {
    pack: { name: '10-Class Yoga Pack', left: 6, total: 10, bought: 'Sep 14, 2026', expires: 'Mar 14, 2027' },
    membership: { name: 'Monthly Massage Club', perks: 'One massage a month and 10% off add-ons', price: 85, renews: 'Nov 28', credits: 1, active: subscriptionActive },
    visitsThisYear: 14,
    visitsToReward: 2,
  };
});

route('POST', '/portal/subscription/cancel', (req) => {
  requireCustomer(req);
  subscriptionActive = false;
  return { endsOn: 'Nov 28' };
});

route('GET', '/portal/invoices', (req) => {
  requireCustomer(req);
  return [
    { id: 'INV-2041', description: 'Monthly Massage Club', date: 'Oct 28, 2026', amount: 85, status: 'paid' },
    { id: 'INV-2017', description: 'Signature Facial', date: 'Oct 25, 2026', amount: 85, status: 'paid' },
    { id: 'INV-1988', description: '10-Class Yoga Pack', date: 'Sep 14, 2026', amount: 180, status: 'paid' },
    { id: 'INV-1960', description: 'Deep Tissue Massage', date: 'Oct 4, 2026', amount: 95, status: 'refunded' },
    { id: 'INV-1932', description: 'Monthly Massage Club', date: 'Sep 28, 2026', amount: 85, status: 'paid' },
  ];
});

route('GET', '/portal/files', (req) => {
  requireCustomer(req);
  return {
    files: [
      { id: 'f1', name: 'Home exercise plan.pdf', sharedBy: 'Liam Carter', size: '1.2 MB' },
      { id: 'f2', name: 'Intake form (signed).pdf', sharedBy: 'You', size: '240 KB' },
      { id: 'f3', name: 'Skincare routine.pdf', sharedBy: 'Noah Kim', size: '680 KB' },
    ],
    note: { from: 'Maya', text: "Drink plenty of water before Thursday's session, and do the shoulder stretches twice a day." },
  };
});

route('POST', '/portal/data-deletion', (req) => {
  requireCustomer(req);
  return { ok: true };
});
