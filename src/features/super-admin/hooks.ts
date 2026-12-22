import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminApi, type PlanFeature, type TenantStatus } from './api';

export function useAdminOverview() {
  return useQuery({ queryKey: ['admin', 'overview'], queryFn: adminApi.overview });
}

export function useTenants(q: string) {
  return useQuery({ queryKey: ['admin', 'workspaces', q], queryFn: () => adminApi.workspaces(q || undefined), placeholderData: keepPreviousData });
}

export function useSetTenantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TenantStatus }) => adminApi.setStatus(id, status),
    onSuccess: (w) => {
      toast.success(w.status === 'suspended' ? `${w.name} suspended. Its booking page is offline.` : `${w.name} reactivated`);
      return qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useImpersonate() {
  return useMutation({ mutationFn: adminApi.impersonate, onSuccess: () => toast.info('Support session started. This action is recorded in the audit log.') });
}

export function useAssignTicket() {
  return useMutation({ mutationFn: adminApi.assignTicket, onSuccess: () => toast.success('Ticket assigned to you') });
}

export function usePlans() {
  return useQuery({ queryKey: ['admin', 'plans'], queryFn: adminApi.plans });
}

export function useSavePlans() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (features: PlanFeature[]) => adminApi.savePlans(features),
    onSuccess: (data) => {
      qc.setQueryData(['admin', 'plans'], data);
      toast.success('Plan entitlements updated for all workspaces');
    },
  });
}

export function useSystemStatus() {
  return useQuery({ queryKey: ['admin', 'system'], queryFn: adminApi.system, refetchInterval: 60_000 });
}
