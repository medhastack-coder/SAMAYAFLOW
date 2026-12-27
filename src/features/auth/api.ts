import { api, post } from '@/services/api/client';
import type { Role, Session, Workspace } from '@/types/domain';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface WorkspaceInput {
  name: string;
  industry: string;
  timeZone: string;
  currency: string;
  locale: string;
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
  login: (body: { email: string; password: string; remember: boolean }) => post<{ data: { twoFactorRequired: boolean } }>('/auth/login', body).then((r) => r.data),
  verifyTwoFactor: (body: { code: string } | { recoveryCode: string }) => post<void>('/auth/2fa', body),
  logout: () => post<void>('/auth/logout'),
  register: (body: RegisterInput) => post<unknown>('/auth/register', body),
  verifyEmail: (token: string) => post<void>('/auth/verify-email', { token }),
  resendVerification: (email: string) => post<unknown>('/auth/resend-verification', { email }),
  forgotPassword: (email: string) => post<unknown>('/auth/forgot', { email }),
  resetPassword: (body: { email: string; token: string; password: string }) => post<void>('/auth/reset', body),
  acceptInvitation: (token: string) => post<{ data: Workspace }>('/invitations/accept', { token }).then((r) => r.data),
  createWorkspace: (body: WorkspaceInput) => post<{ data: Workspace }>('/workspaces', body).then((r) => r.data),
};
