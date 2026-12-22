import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Workflow } from '@/types/domain';
import { automationApi } from './api';

const KEY = ['workflows'] as const;

export function useWorkflows() {
  return useQuery({ queryKey: KEY, queryFn: automationApi.list });
}

export function useWorkflowLog() {
  return useQuery({ queryKey: [...KEY, 'log'], queryFn: automationApi.log, refetchInterval: 30_000 });
}

/** Optimistic toggle: the switch flips at once and rolls back if the request fails. */
export function useToggleWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => automationApi.setActive(id, active),
    onMutate: async ({ id, active }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Workflow[]>(KEY);
      qc.setQueryData<Workflow[]>(KEY, (list) => list?.map((w) => (w.id === id ? { ...w, active } : w)));
      return { prev };
    },
    onError: (err, _v, ctx) => {
      qc.setQueryData(KEY, ctx?.prev);
      toast.error(err.message);
    },
    onSuccess: (w) => toast.info(`${w.name} ${w.active ? 'turned on' : 'paused'}`),
  });
}
