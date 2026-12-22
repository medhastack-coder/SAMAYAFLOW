import { apiKeys, bookings, integrations, packages, services, settings, subscriptions, team, transactions, workflows } from '../db';
import { HttpError, route } from '../router';
import { requireRole } from './auth';

const OWNER = ['owner'] as const;
const MANAGERS = ['owner', 'admin'] as const;

// ---------- Payments ----------
route('GET', '/payments/summary', (req) => {
  requireRole(req, ...OWNER);
  const gross = transactions.filter((t) => t.status === 'succeeded').reduce((s, t) => s + t.amount, 0);
  return {
    grossVolume: gross * 18,
    mrr: subscriptions.reduce((s, x) => s + x.mrr, 0),
    subscribers: subscriptions.reduce((s, x) => s + x.subscribers, 0),
    refunded: transactions.filter((t) => t.status === 'refunded').reduce((s, t) => s + t.amount, 0),
    failed: transactions.filter((t) => t.status === 'failed').length,
  };
});

route('GET', '/payments/transactions', (req) => {
  requireRole(req, ...OWNER);
  const { status } = req.query;
  return transactions.filter((t) => !status || t.status === status);
});

route('POST', '/payments/transactions/:id/refund', (req) => {
  requireRole(req, ...OWNER);
  const t = transactions.find((x) => x.id === req.params.id);
  if (!t) throw new HttpError(404, 'Transaction not found');
  if (t.status !== 'succeeded') throw new HttpError(422, 'Only successful payments can be refunded.');
  t.status = 'refunded';
  return t;
});

route('GET', '/payments/packages', (req) => {
  requireRole(req, ...OWNER);
  return packages;
});

route('GET', '/payments/subscriptions', (req) => {
  requireRole(req, ...OWNER);
  return subscriptions;
});

// ---------- Automation ----------
route('GET', '/workflows', (req) => {
  requireRole(req, ...OWNER);
  return workflows;
});

route('PATCH', '/workflows/:id', (req) => {
  requireRole(req, ...OWNER);
  const w = workflows.find((x) => x.id === req.params.id);
  if (!w) throw new HttpError(404, 'Workflow not found');
  w.active = Boolean(req.body.active);
  return w;
});

route('GET', '/workflows/log', (req) => {
  requireRole(req, ...OWNER);
  return [
    { id: 'e1', workflow: '24h reminder', detail: 'Email → emma.wilson@mail.com', ok: true, retry: '', time: '2m' },
    { id: 'e2', workflow: '24h reminder', detail: 'SMS → +1 415 555 1037', ok: true, retry: '', time: '2m' },
    { id: 'e3', workflow: 'Payment failed recovery', detail: 'Email → ravi.iyer@mail.com', ok: false, retry: 'Retry 2/3', time: '14m' },
    { id: 'e4', workflow: 'No-show follow-up', detail: 'Webhook → crm.example.com', ok: true, retry: '', time: '1h' },
    { id: 'e5', workflow: 'Feedback request', detail: 'Email → leah.cohen@mail.com', ok: true, retry: '', time: '2h' },
  ];
});

// ---------- Analytics ----------
route('GET', '/analytics/overview', (req) => {
  requireRole(req, ...MANAGERS);
  const by = (s: string) => bookings.filter((b) => b.status === s).length;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  return {
    statusCounts: { total: bookings.length, confirmed: by('confirmed'), pending: by('pending'), completed: by('completed'), cancelled: by('cancelled'), noshow: by('noshow') },
    funnel: [
      { label: 'Page views', value: 12840 },
      { label: 'Service selected', value: 6210 },
      { label: 'Time selected', value: 3920 },
      { label: 'Details completed', value: 2870 },
      { label: 'Booking confirmed', value: 2412 },
    ],
    sources: [
      { name: 'Instagram', value: 32 },
      { name: 'Google', value: 26 },
      { name: 'Direct', value: 18 },
      { name: 'Newsletter', value: 14 },
      { name: 'WordPress embed', value: 10 },
    ],
    revenueByService: services.map((s) => ({ name: s.name.split(' ').slice(0, 2).join(' '), revenue: s.price * s.bookings })),
    heatmap: {
      days,
      hours,
      values: days.map((_, di) => hours.map((h) => Math.max(0.06, Math.min(1, 0.3 + Math.sin(h / 2 + di) * 0.35 + (h >= 17 ? 0.35 : 0) + (di === 5 && h < 13 ? 0.3 : 0))))),
    },
    team: team.map((t) => {
      const mine = bookings.filter((b) => b.provider.id === t.id);
      return {
        id: t.id,
        name: t.name,
        bookings: mine.length,
        completed: mine.filter((b) => b.status === 'completed').length,
        noShows: mine.filter((b) => b.status === 'noshow').length,
        revenue: mine.filter((b) => b.paid === 'paid').reduce((s, b) => s + b.amount, 0),
        utilization: t.utilization,
      };
    }),
  };
});

// ---------- Integrations ----------
route('GET', '/integrations', (req) => {
  requireRole(req, ...OWNER);
  return integrations;
});

route('POST', '/integrations/:id/:action', (req) => {
  requireRole(req, ...OWNER);
  const i = integrations.find((x) => x.id === req.params.id);
  if (!i) throw new HttpError(404, 'Integration not found');
  i.connected = req.params.action === 'connect';
  return i;
});

// ---------- Settings ----------
route('GET', '/settings/workspace', (req) => {
  requireRole(req, ...OWNER);
  return settings.workspace;
});

route('PUT', '/settings/workspace', (req) => {
  requireRole(req, ...OWNER);
  Object.assign(settings.workspace, req.body);
  return settings.workspace;
});

route('GET', '/settings/roles', (req) => {
  requireRole(req, ...OWNER);
  return {
    permissions: ['View bookings', 'Manage bookings', 'Manage services', 'View customers', 'Export customers', 'View reports', 'Manage payments', 'Manage settings'],
    roles: settings.roles,
  };
});

route('PUT', '/settings/roles', (req) => {
  requireRole(req, ...OWNER);
  // Owner permissions can never be reduced
  settings.roles = { ...req.body, Owner: settings.roles.Owner };
  return settings.roles;
});

route('GET', '/settings/security', (req) => {
  requireRole(req, ...OWNER);
  return settings.security;
});

route('PUT', '/settings/security', (req) => {
  requireRole(req, ...OWNER);
  Object.assign(settings.security, req.body);
  return settings.security;
});

route('GET', '/settings/api-keys', (req) => {
  requireRole(req, ...OWNER);
  return apiKeys;
});

route('POST', '/settings/api-keys', (req) => {
  requireRole(req, ...OWNER);
  const secret = 'sk_live_' + [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
  apiKeys.push({ id: 'k' + Date.now(), name: req.body.name || 'New key', masked: `sk_live_••••${secret.slice(-4)}`, scopes: 'bookings:read', expires: 'Never' });
  // The full secret is only returned once, at creation
  return { secret };
});

route('DELETE', '/settings/api-keys/:id', (req) => {
  requireRole(req, ...OWNER);
  const i = apiKeys.findIndex((k) => k.id === req.params.id);
  if (i < 0) throw new HttpError(404, 'Key not found');
  apiKeys.splice(i, 1);
  return { ok: true };
});

route('GET', '/settings/webhooks', (req) => {
  requireRole(req, ...OWNER);
  return {
    endpoint: 'https://crm.aurawellness.com/hooks/slotra',
    active: true,
    events: ['booking.created', 'booking.cancelled', 'booking.rescheduled', 'payment.succeeded'],
    deliveries: [
      { id: 'd1', event: 'booking.created', code: 200, time: '120 ms' },
      { id: 'd2', event: 'payment.succeeded', code: 200, time: '98 ms' },
      { id: 'd3', event: 'booking.cancelled', code: 500, time: 'retrying' },
    ],
  };
});
