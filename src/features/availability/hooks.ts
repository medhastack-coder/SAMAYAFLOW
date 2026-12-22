import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Availability } from '@/types/domain';
import { availabilityApi } from './api';

export function useAvailabilitySchedule(memberId: string) {
  return useQuery({ queryKey: ['availability', memberId], queryFn: () => availabilityApi.get(memberId) });
}

export function useSaveAvailability(memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<Availability, 'memberId'>) => availabilityApi.save(memberId, body),
    onSuccess: (data) => {
      qc.setQueryData(['availability', memberId], data);
      // Public slots depend on availability
      qc.invalidateQueries({ queryKey: ['public'] });
      toast.success('Availability saved. New slots are live on your booking page.');
    },
  });
}
