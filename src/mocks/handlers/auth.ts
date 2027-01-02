import type { MeResponse } from '@/features/auth/api';
import type { Role, Session } from '@/types/domain';
import { slugify } from '@/lib/utils';
import { P } from '@/modules/permissions';
import { team, workspaces } from '../db';
import { HttpError, mockCookie, route, type MockRequest } from '../router';

const ROLE_PERMISSIONS: Record<Role, string[]> = {
  owner: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.customersManage, P.customersExport, P.formsManage, P.pagesManage, P.paymentsManage, P.automationManage, P.analyticsView, P.integrationsManage, P.settingsManage],
  admin: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.customersManage, P.formsManage, P.pagesManage, P.analyticsView],
  staff: [P.scheduleOwn, P.availabilityOwn, P.customersAssigned],
  customer: [],
  superadmin: [P.platformView, P.platformWorkspaces, P.platformPlans, P.platformSystem],
};

const USERS: Record<Exclude<Role, 'customer'>, Pick<Session['user'], 'id' | 'name' | 'email'>> = {
  owner: { id: 'u1', name: 'Alex Morgan', email: 'alex@aurawellness.com' },
  admin: { id: 'u2', name: 'Sam Rivera', email: 'sam@aurawellness.com' },
  staff: { id: 'u3', name: team[0].name, email: team[0].email },
  superadmin: { id: 'u0', name: 'Platform Admin', email: 'superadmin@slotra.app' },
};

let twoFactorOn = true;

/** The account waiting for its two-factor code */
let pending: Role | null = null;

/** Demo tokens look like "mock.owner". A real API issues signed tokens. */
export function roleFromToken(token: string | null): Role {
  const role = token?.startsWith('mock.') ? (token.slice(5) as Role) : null;
  if (!role || !(role in ROLE_PERMISSIONS)) throw new HttpError(401, 'Your session has expired. Please sign in again.');
  return role;
}

export const requireRole = (req: MockRequest, ...roles: Role[]) => {
  const role = roleFromToken(req.token);
  if (!roles.includes(role)) throw new HttpError(403, "You don't have permission to do that.");
  return role;
};

/** Staff only ever see their own bookings and customers */
export const scopedMemberId = (req: MockRequest) => (roleFromToken(req.token) === 'staff' ? team[0].id : undefined);

function roleForEmail(email: string): Role {
  const e = email.toLowerCase();
  if (e.endsWith('@slotra.app') || e.includes('superadmin')) return 'superadmin';
  if (e.startsWith('maya') || e.includes('staff')) return 'staff';
  return 'owner';
}

route('POST', '/auth/login', ({ body }) => {
  if (!body.email || String(body.password ?? '').length < 8) throw new HttpError(401, 'Email or password is incorrect.');
  pending = roleForEmail(body.email);
  return { data: { twoFactorRequired: true } };
});

route('POST', '/auth/2fa', ({ body }) => {
  if (!pending) throw new HttpError(401, 'Please sign in again.');
  if (!body.recoveryCode && !/^\d{6}$/.test(body.code ?? '')) throw new HttpError(422, 'Enter the 6-digit code from your authenticator app.');
  if (body.code === '000000') throw new HttpError(401, 'That code is not correct.');
  mockCookie.set(pending);
  pending = null;
});

// The same answer whether or not the email is known, like the real API
const OK = { data: { ok: true } };

route('POST', '/auth/register', ({ body }) => {
  if (String(body.password ?? '').length < 12) throw new HttpError(422, 'Please correct the highlighted fields.', { password: 'Use at least 12 characters' });
  return OK;
});

route('POST', '/workspaces', (req) => {
  requireRole(req, 'owner', 'admin', 'staff');
  const workspace = { id: `w${workspaces.length + 1}`, name: String(req.body.name), slug: slugify(String(req.body.name)), currency: String(req.body.currency), timeZone: String(req.body.timeZone), icon: 'briefcase' as const };
  workspaces.push(workspace);
  return { data: workspace };
});
route('POST', '/auth/verify-email', () => undefined);
route('POST', '/auth/reset', () => undefined);
route('POST', '/auth/forgot', () => OK);
route('POST', '/auth/resend-verification', () => OK);
route('POST', '/auth/logout', () => mockCookie.set(null));

route('GET', '/me', (req): MeResponse => {
  const role = roleFromToken(req.token);
  if (role === 'customer') throw new HttpError(403, 'Customers use the customer portal.');
  const workspace = req.workspaceId ? workspaces.find((w) => w.id === req.workspaceId) : workspaces[0];
  if (!workspace) throw new HttpError(404, 'We could not find that.');
  return {
    data: {
      user: { ...USERS[role], emailVerified: true, twoFactorEnabled: twoFactorOn, twoFactorRequiredBy: null },
      workspace,
      workspaces,
      roles: role === 'superadmin' ? [] : [role],
      providerId: role === 'staff' ? team[0].id : null,
      permissions: ROLE_PERMISSIONS[role],
    },
  };
});

// ---------- Own account ----------
const checkPassword = ({ body }: MockRequest) => {
  if (String(body.currentPassword ?? '').length < 8) throw new HttpError(422, 'The password is incorrect.', { currentPassword: 'The password is incorrect.' });
};
const recoveryCodes = () => ({ data: { recoveryCodes: Array.from({ length: 10 }, () => crypto.randomUUID().slice(0, 13).replace(/^(.{6})(..)-/, '$1-$2')) } });

route('PUT', '/me/password', checkPassword);
route('POST', '/me/2fa', (req) => {
  checkPassword(req);
  const secret = 'DEMODEMODEMODEMODEMODEMODEMODEMO';
  return { data: { secret, otpauthUrl: `otpauth://totp/Slotra:demo?secret=${secret}&issuer=Slotra` } };
});
route('POST', '/me/2fa/confirm', () => {
  twoFactorOn = true;
  return recoveryCodes();
});
route('POST', '/me/2fa/recovery-codes', (req) => {
  checkPassword(req);
  return recoveryCodes();
});
route('POST', '/me/2fa/disable', (req) => {
  checkPassword(req);
  twoFactorOn = false;
});
route('POST', '/invitations/accept', () => ({ data: workspaces[0] }));
