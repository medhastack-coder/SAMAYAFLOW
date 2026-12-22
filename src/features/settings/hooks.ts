import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { settingsApi, type RolesMatrix, type SecuritySettings } from './api';

const k = (...parts: string[]) => ['settings', ...parts];

export function useWorkspaceSettings() {
  return useQuery({ queryKey: k('workspace'), queryFn: settingsApi.workspace });
}

export function useSaveWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.saveWorkspace,
    onSuccess: (data) => {
      qc.setQueryData(k('workspace'), data);
      toast.success('Workspace details saved');
    },
  });
}

export function useRoles() {
  return useQuery({ queryKey: k('roles'), queryFn: settingsApi.roles });
}

export function useSaveRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.saveRoles,
    onSuccess: (roles) => {
      qc.setQueryData<RolesMatrix>(k('roles'), (m) => (m ? { ...m, roles } : m));
      toast.success('Role permissions updated');
    },
  });
}

export function useSecurity() {
  return useQuery({ queryKey: k('security'), queryFn: settingsApi.security });
}

export function useSaveSecurity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<SecuritySettings>) => settingsApi.saveSecurity(body),
    onSuccess: (data) => qc.setQueryData(k('security'), data),
  });
}

export function useApiKeys() {
  return useQuery({ queryKey: k('api-keys'), queryFn: settingsApi.apiKeys });
}

export function useCreateApiKey() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: settingsApi.createApiKey, onSuccess: () => qc.invalidateQueries({ queryKey: k('api-keys') }) });
}

export function useRevokeApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.revokeApiKey,
    onSuccess: () => {
      toast.success('Key revoked. Requests using it now fail.');
      return qc.invalidateQueries({ queryKey: k('api-keys') });
    },
  });
}

export function useWebhooks() {
  return useQuery({ queryKey: k('webhooks'), queryFn: settingsApi.webhooks });
}
