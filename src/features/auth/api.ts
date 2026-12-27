import { api, post } from '@/services/api/client';
import type { Role, Session, Workspace } from '@/types/domain';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface WorkspaceInput {
  name: string;
  slug: string;
  industry: string;
  timeZone: string;
  teamSize: string;
}

/** The part of GET /me this app uses. The full shape is "Me" in the API contract. */
export interface MeResponse {
  data: {
    user: Session['user'];
    workspace: Workspace | null;
    workspaces: Workspace[];
    roles: string[];
    providerId: string | null;
    permissions: string[];
  };
}

/** Which portal to open. What the user may do there comes from their permissions. */
function portalRole({ roles, permissions }: MeResponse['data']): Role {
  if (permissions.includes('platform.view')) return 'superadmin';
  if (roles.includes('owner')) return 'owner';
  return permissions.includes('bookings.view') ? 'admin' : 'staff';
}

export const authApi = {
  me: async (workspaceId: string | null): Promise<Session> => {
    const { data } = (await api.get<MeResponse>('/me', { headers: workspaceId ? { 'X-Workspace-Id': workspaceId } : {} })).data;
    return {
      user: data.user,
      role: portalRole(data),
      memberId: data.providerId ?? undefined,
      workspace: data.workspace,
      workspaces: data.workspaces,
      permissions: data.permissions,
    };
  },
  login: (body: { email: string; password: string }) => post<{ data: { twoFactorRequired: boolean } }>('/auth/login', body).then((r) => r.data),
  verifyTwoFactor: (code: string) => post<void>('/auth/2fa', { code }),
  logout: () => post<void>('/auth/logout'),
  // Not in the backend yet (Phase 1): these still answer from the mocks
  register: (body: RegisterInput) => post<{ ok: true }>('/auth/register', body),
  createWorkspace: (body: WorkspaceInput) => post<{ ok: true }>('/auth/workspace', body),
  forgotPassword: (email: string) => post<{ ok: true }>('/auth/forgot', { email }),
  resendVerification: () => post<{ ok: true }>('/auth/resend-verification'),
};
