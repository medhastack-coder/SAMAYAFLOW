import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { customersApi } from './api';

export function useCustomers(params: { q?: string; tag?: string } = {}, enabled = true) {
  return useQuery({ queryKey: ['customers', 'list', params], queryFn: () => customersApi.list(params), placeholderData: keepPreviousData, enabled });
}

export function useCustomer(id: string | null) {
  return useQuery({ queryKey: ['customers', 'detail', id], queryFn: () => customersApi.get(id!), enabled: !!id });
}

export function useCustomerStats() {
  return useQuery({ queryKey: ['customers', 'stats'], queryFn: customersApi.stats });
}
