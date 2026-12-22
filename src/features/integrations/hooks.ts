import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { integrationsApi } from './api';

export function useIntegrations() {
  return useQuery({ queryKey: ['integrations'], queryFn: integrationsApi.list });
}

export function useSetIntegration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, connect }: { id: string; connect: boolean }) => integrationsApi.setConnected(id, connect),
    onSuccess: (i) => {
      toast.success(i.connected ? `${i.name} connected` : `${i.name} disconnected`);
      return qc.invalidateQueries({ queryKey: ['integrations'] });
    },
  });
}
