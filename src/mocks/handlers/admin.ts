import { HttpError, route } from '../router';
import { requireRole } from './auth';

const names = ['Aura Wellness Studio', 'Glow Beauty Bar', 'Morgan Consulting', 'BrightPath Tutors', 'Smile Dental Studio', 'TalentBridge Recruiting', 'Flow Yoga Collective', 'FixIt Home Services', 'Pawsome Vet Clinic', 'Ledger & Co Accounting', 'Iron Temple Gym', 'Lens & Light Photography'];
const plans = ['Pro', 'Starter', 'Teams', 'Pro', 'Teams', 'Teams', 'Pro', 'Starter', 'Pro', 'Teams', 'Pro', 'Starter'] as const;
const members = [4, 1, 3, 6, 9, 8, 5, 2, 7, 12, 4, 1];
const bookingCounts = [1284, 96, 412, 2210, 3120, 1870, 2650, 140, 1980, 760, 3340, 58];

const tenants = names.map((name, i) => ({
  id: 'ws' + i,
  name,
  owner: `owner@${name.split(' ')[0].toLowerCase()}.com`,
  plan: plans[i],
  members: members[i],
  bookings: bookingCounts[i],
  status: (i === 7 ? 'suspended' : i === 11 ? 'trial' : 'active') as 'active' | 'suspended' | 'trial',
  created: new Date(2025, i, 3 + i).toISOString(),
}));

const entitlements = {
  plans: ['Starter · $0', 'Pro · $19', 'Teams · $39/seat'],
  features: [
    ['Services', '3', 'Unlimited', 'Unlimited'],
    ['Team members', '1', '1', 'Unlimited'],
    ['Payments & invoices', false, true, true],
    ['SMS / WhatsApp reminders', false, true, true],
    ['Packages & subscriptions', false, true, true],
    ['Round-robin & collective', false, false, true],
    ['Workflows & webhooks', false, false, true],
    ['REST API access', false, false, true],
    ['Custom domain', false, true, true],
    ['Remove branding', false, true, true],
    ['SSO', false, false, true],
  ].map(([name, ...values]) => ({ name: name as string, values: values as (string | boolean)[] })),
};

route('GET', '/admin/overview', (req) => {
  requireRole(req, 'superadmin');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mrr = [148, 159, 171, 180, 192, 204, 219, 231, 246, 258, 271, 285];
  const newWs = [610, 580, 720, 690, 810, 860, 900, 940, 1010, 980, 1090, 1150];
  return {
    stats: { workspaces: 12480, users: 48210, bookings: 391204, mrr: 284900, churn: 1.8 },
    growth: months.map((m, i) => ({ month: m, mrr: mrr[i] * 1000, workspaces: newWs[i] })),
    planMix: [
      { plan: 'Starter', share: 58 },
      { plan: 'Pro', share: 31 },
      { plan: 'Teams', share: 11 },
    ],
    tickets: [
      { id: 't1', title: 'Outlook calendar sync failing', workspace: 'Smile Dental Studio', priority: 'High' },
      { id: 't2', title: 'Refund not showing on dashboard', workspace: 'Glow Beauty Bar', priority: 'Medium' },
      { id: 't3', title: 'Custom domain SSL pending', workspace: 'Ledger & Co', priority: 'Low' },
      { id: 't4', title: 'Request: Arabic booking page', workspace: 'Iron Temple Gym', priority: 'Low' },
    ],
    topWorkspaces: [...tenants].sort((a, b) => b.bookings - a.bookings).slice(0, 5),
  };
});

route('GET', '/admin/workspaces', (req) => {
  requireRole(req, 'superadmin');
  const q = (req.query.q ?? '').toLowerCase();
  return tenants.filter((w) => !q || `${w.name} ${w.owner}`.toLowerCase().includes(q));
});

route('PATCH', '/admin/workspaces/:id', (req) => {
  requireRole(req, 'superadmin');
  const w = tenants.find((x) => x.id === req.params.id);
  if (!w) throw new HttpError(404, 'Workspace not found');
  w.status = req.body.status;
  return w;
});

route('POST', '/admin/workspaces/:id/impersonate', (req) => {
  requireRole(req, 'superadmin');
  return { ok: true, audited: true };
});

route('POST', '/admin/tickets/:id/assign', (req) => {
  requireRole(req, 'superadmin');
  return { ok: true };
});

route('GET', '/admin/plans', (req) => {
  requireRole(req, 'superadmin');
  return entitlements;
});

route('PUT', '/admin/plans', (req) => {
  requireRole(req, 'superadmin');
  entitlements.features = req.body.features;
  return entitlements;
});

route('GET', '/admin/system', (req) => {
  requireRole(req, 'superadmin');
  return {
    metrics: [
      { label: 'API latency (p95)', value: '142 ms', icon: 'gauge' },
      { label: 'Queue backlog', value: '38 jobs', icon: 'list-ordered' },
      { label: 'Webhook success', value: '99.82%', icon: 'webhook' },
      { label: 'Last backup', value: '2 hours ago', icon: 'database-backup' },
    ],
    services: [
      ['Web application', true],
      ['REST API', true],
      ['Reminder worker (cron)', true],
      ['Calendar sync worker', false],
      ['Email (SMTP)', true],
      ['SMS provider', true],
      ['Payment webhooks', true],
    ].map(([name, ok]) => ({ name, ok })),
    audit: [
      ['lock', '5 failed sign-ins, account locked', 'owner@fixit.com', '192.168.4.21', '4 min ago'],
      ['role', 'Role changed: Employee → Admin', 'alex@aurawellness.com', '10.0.2.14', '22 min ago'],
      ['key', 'API key created (bookings:write)', 'dev@talentbridge.io', '34.201.8.9', '1 hour ago'],
      ['export', 'Customer data exported (2,410 rows)', 'priya@smiledental.com', '81.2.69.142', '3 hours ago'],
      ['suspend', 'Workspace suspended: FixIt Home Services', 'superadmin@slotra.app', '10.0.0.1', 'Yesterday'],
      ['billing', 'Plan upgraded: Starter → Pro', 'sofia@flowyoga.com', '62.4.11.80', 'Yesterday'],
    ].map(([kind, event, user, ip, time], i) => ({ id: 'a' + i, kind, event, user, ip, time })),
  };
});
