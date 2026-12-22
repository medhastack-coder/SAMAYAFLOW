import { get } from '@/services/api/client';
import type { Booking, Customer } from '@/types/domain';

export interface CustomerDetail {
  customer: Customer;
  history: Booking[];
  package: { name: string; left: number; total: number; expires: string };
}

export interface CustomerStats {
  total: number;
  returningRate: number;
  lifetimeValue: number;
  newThisMonth: number;
}

export const customersApi = {
  list: (params: { q?: string; tag?: string }) => get<Customer[]>('/customers', params),
  get: (id: string) => get<CustomerDetail>(`/customers/${id}`),
  stats: () => get<CustomerStats>('/customers/stats'),
};
