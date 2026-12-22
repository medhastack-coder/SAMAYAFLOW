import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Transaction } from '@/types/domain';
import { paymentsApi } from './api';

export function usePaymentsSummary() {
  return useQuery({ queryKey: ['payments', 'summary'], queryFn: paymentsApi.summary });
}

export function useTransactions(status?: Transaction['status']) {
  return useQuery({ queryKey: ['payments', 'transactions', status ?? 'all'], queryFn: () => paymentsApi.transactions(status), placeholderData: keepPreviousData });
}

export function useRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: paymentsApi.refund,
    onSuccess: (t) => {
      toast.success(`Refunded $${t.amount} to ${t.customer.name}`);
      return qc.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

export function usePackages() {
  return useQuery({ queryKey: ['payments', 'packages'], queryFn: paymentsApi.packages });
}

export function useSubscriptions() {
  return useQuery({ queryKey: ['payments', 'subscriptions'], queryFn: paymentsApi.subscriptions });
}
