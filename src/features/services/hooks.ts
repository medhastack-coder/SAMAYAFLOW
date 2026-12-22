import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ServiceInput } from '@/types/domain';
import { servicesApi } from './api';

const KEY = ['services'] as const;

export function useServices() {
  return useQuery({ queryKey: KEY, queryFn: servicesApi.list });
}

export function useSaveService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: ServiceInput & { id?: string }) => (id ? servicesApi.update(id, body) : servicesApi.create(body)),
    onSuccess: (s, vars) => {
      toast.success(vars.id ? 'Service updated' : `"${s.name}" created`);
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useToggleService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => servicesApi.setActive(id, active),
    onSuccess: (s) => {
      toast.info(`${s.name} ${s.active ? 'published' : 'unpublished'}`);
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useDuplicateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: servicesApi.duplicate,
    onSuccess: () => {
      toast.info('Service duplicated');
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
