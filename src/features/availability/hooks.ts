import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { availabilityApi, type Schedule } from './api';

export function useAvailabilitySchedule(scope: string) {
  return useQuery({ queryKey: ['availability', scope], queryFn: () => availabilityApi.get(scope) });
}

export function useSaveAvailability(scope: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Schedule) => availabilityApi.save(scope, body),
    onSuccess: ({ schedule }) => {
      // Providers without their own hours follow the business hours
      if (scope === 'workspace') qc.removeQueries({ queryKey: ['availability'], predicate: (q) => q.queryKey[1] !== scope });
      qc.setQueryData(['availability', scope], schedule);
      // Public slots depend on availability
      qc.invalidateQueries({ queryKey: ['public'] });
      toast.success('Hours saved');
    },
  });
}
