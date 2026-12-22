import { get, post } from '@/services/api/client';
import type { Session, Workspace } from '@/types/domain';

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

export const authApi = {
  me: () => get<Session>('/me'),
  login: (body: { email: string; password: string; remember: boolean }) => post<{ challengeId: string }>('/auth/login', body),
  verifyTwoFactor: (body: { challengeId: string; code: string }) => post<{ token: string }>('/auth/2fa', body),
  register: (body: RegisterInput) => post<{ ok: true }>('/auth/register', body),
  createWorkspace: (body: WorkspaceInput) => post<{ token: string }>('/auth/workspace', body),
  forgotPassword: (email: string) => post<{ ok: true }>('/auth/forgot', { email }),
  resendVerification: () => post<{ ok: true }>('/auth/resend-verification'),
  logout: () => post<{ ok: true }>('/auth/logout'),
  switchWorkspace: (id: string) => post<Workspace>('/workspaces/switch', { id }),
};
