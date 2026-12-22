import type { Role, Session } from '@/types/domain';
import { P } from '@/modules/permissions';
import { team, workspaces } from '../db';
import { HttpError, route, type MockRequest } from '../router';

const ROLE_PERMISSIONS: Record<Role, string[]> = {
  owner: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.customersExport, P.formsManage, P.pagesManage, P.paymentsManage, P.automationManage, P.analyticsView, P.integrationsManage, P.settingsManage],
  admin: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.formsManage, P.pagesManage, P.analyticsView],
  staff: [P.scheduleOwn, P.availabilityOwn, P.customersAssigned],
  customer: [],
  superadmin: [P.platformView, P.platformWorkspaces, P.platformPlans, P.platformSystem],
};

const USERS: Record<Exclude<Role, 'customer'>, Session['user']> = {
  owner: { id: 'u1', name: 'Alex Morgan', email: 'alex@aurawellness.com' },
  admin: { id: 'u2', name: 'Sam Rivera', email: 'sam@aurawellness.com' },
  staff: { id: 'u3', name: team[0].name, email: team[0].email },
  superadmin: { id: 'u0', name: 'Platform Admin', email: 'superadmin@slotra.app' },
};

let currentWorkspace = 0;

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
  if (!body.email || String(body.password ?? '').length < 8) throw new HttpError(422, 'Email or password is incorrect.');
  return { challengeId: btoa(roleForEmail(body.email)) };
});

route('POST', '/auth/2fa', ({ body }) => {
  if (!/^\d{6}$/.test(body.code ?? '')) throw new HttpError(422, 'Enter the 6-digit code from your authenticator app.');
  if (body.code === '000000') throw new HttpError(422, 'That code has expired. Try the next one.');
  return { token: 'mock.' + atob(body.challengeId) };
});

route('POST', '/auth/register', ({ body }) => {
  if (String(body.email).endsWith('@taken.com')) throw new HttpError(422, 'An account with this email already exists.', { email: 'Already registered' });
  return { ok: true };
});

route('POST', '/auth/workspace', () => ({ token: 'mock.owner' }));
route('POST', '/auth/forgot', () => ({ ok: true }));
route('POST', '/auth/resend-verification', () => ({ ok: true }));
route('POST', '/auth/logout', () => ({ ok: true }));

route('GET', '/me', (req): Session => {
  const role = roleFromToken(req.token);
  if (role === 'customer') throw new HttpError(403, 'Customers use the customer portal.');
  return {
    user: USERS[role],
    role,
    memberId: role === 'staff' ? team[0].id : undefined,
    workspace: workspaces[currentWorkspace],
    workspaces,
    permissions: ROLE_PERMISSIONS[role],
  };
});

route('POST', '/workspaces/switch', ({ body }) => {
  const i = workspaces.findIndex((w) => w.id === body.id);
  if (i < 0) throw new HttpError(404, 'Workspace not found');
  currentWorkspace = i;
  return workspaces[i];
});
