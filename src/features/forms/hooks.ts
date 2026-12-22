import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { formsApi } from './api';

export function useIntakeForm() {
  return useQuery({ queryKey: ['forms', 'intake'], queryFn: formsApi.intake });
}

export function useSaveIntakeForm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: formsApi.saveIntake,
    onSuccess: (data) => {
      qc.setQueryData(['forms', 'intake'], data);
      toast.success('Form published to your booking page');
    },
  });
}

export function useRoutingRules() {
  return useQuery({ queryKey: ['forms', 'routing-rules'], queryFn: formsApi.routingRules });
}
