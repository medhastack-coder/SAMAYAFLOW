import { get, patch, post, put } from '@/services/api/client';

export type TenantStatus = 'active' | 'suspended' | 'trial';

export interface Tenant {
  id: string;
  name: string;
  owner: string;
  plan: 'Starter' | 'Pro' | 'Teams';
  members: number;
  bookings: number;
  status: TenantStatus;
  created: string;
}

export interface AdminOverview {
  stats: { workspaces: number; users: number; bookings: number; mrr: number; churn: number };
  growth: { month: string; mrr: number; workspaces: number }[];
  planMix: { plan: string; share: number }[];
  tickets: { id: string; title: string; workspace: string; priority: 'High' | 'Medium' | 'Low' }[];
  topWorkspaces: Tenant[];
}

export interface PlanFeature {
  name: string;
  values: (string | boolean)[];
}

export interface Entitlements {
  plans: string[];
  features: PlanFeature[];
}

export interface SystemStatus {
  metrics: { label: string; value: string; icon: string }[];
  services: { name: string; ok: boolean }[];
  audit: { id: string; kind: string; event: string; user: string; ip: string; time: string }[];
}

export const adminApi = {
  overview: () => get<AdminOverview>('/admin/overview'),
  workspaces: (q?: string) => get<Tenant[]>('/admin/workspaces', { q }),
  setStatus: (id: string, status: TenantStatus) => patch<Tenant>(`/admin/workspaces/${id}`, { status }),
  impersonate: (id: string) => post<{ ok: true; audited: boolean }>(`/admin/workspaces/${id}/impersonate`),
  assignTicket: (id: string) => post<{ ok: true }>(`/admin/tickets/${id}/assign`),
  plans: () => get<Entitlements>('/admin/plans'),
  savePlans: (features: PlanFeature[]) => put<Entitlements>('/admin/plans', { features }),
  system: () => get<SystemStatus>('/admin/system'),
};
