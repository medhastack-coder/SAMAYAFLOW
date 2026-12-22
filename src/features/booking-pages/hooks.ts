import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { bookingPagesApi } from './api';

export function usePageSettings() {
  return useQuery({ queryKey: ['pages', 'settings'], queryFn: bookingPagesApi.settings });
}

export function useSavePageSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: bookingPagesApi.saveSettings,
    onSuccess: (data) => {
      qc.setQueryData(['pages', 'settings'], data);
      toast.success('Booking page published');
    },
  });
}

export function useBookingLinks() {
  return useQuery({ queryKey: ['pages', 'links'], queryFn: bookingPagesApi.links });
}

export function useCreateBookingLink() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: bookingPagesApi.createLink, onSuccess: () => qc.invalidateQueries({ queryKey: ['pages', 'links'] }) });
}
