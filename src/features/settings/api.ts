import { del, get, post, put } from '@/services/api/client';

export interface WorkspaceSettings {
  name: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  description: string;
}

export interface RolesMatrix {
  permissions: string[];
  /** Role name → one flag (1/0) per permission, in the same order */
  roles: Record<string, number[]>;
}

export interface SecuritySettings {
  twoFactor: boolean;
  rateLimit: boolean;
  sessionTimeout: boolean;
  restrictDownloads: boolean;
  backups: boolean;
  retention: boolean;
}

export interface ApiKey {
  id: string;
  name: string;
  masked: string;
  scopes: string;
  expires: string;
}

export interface WebhookSettings {
  endpoint: string;
  active: boolean;
  events: string[];
  deliveries: { id: string; event: string; code: number; time: string }[];
}

export const settingsApi = {
  workspace: () => get<WorkspaceSettings>('/settings/workspace'),
  saveWorkspace: (body: WorkspaceSettings) => put<WorkspaceSettings>('/settings/workspace', body),
  roles: () => get<RolesMatrix>('/settings/roles'),
  saveRoles: (roles: RolesMatrix['roles']) => put<RolesMatrix['roles']>('/settings/roles', roles),
  security: () => get<SecuritySettings>('/settings/security'),
  saveSecurity: (body: Partial<SecuritySettings>) => put<SecuritySettings>('/settings/security', body),
  apiKeys: () => get<ApiKey[]>('/settings/api-keys'),
  createApiKey: (name: string) => post<{ secret: string }>('/settings/api-keys', { name }),
  revokeApiKey: (id: string) => del<{ ok: true }>(`/settings/api-keys/${id}`),
  webhooks: () => get<WebhookSettings>('/settings/webhooks'),
};
