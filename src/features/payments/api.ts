import { get, post } from '@/services/api/client';
import type { SessionPackage, Subscription, Transaction } from '@/types/domain';

export interface PaymentsSummary {
  grossVolume: number;
  mrr: number;
  subscribers: number;
  refunded: number;
  failed: number;
}

export const paymentsApi = {
  summary: () => get<PaymentsSummary>('/payments/summary'),
  transactions: (status?: Transaction['status']) => get<Transaction[]>('/payments/transactions', { status }),
  refund: (id: string) => post<Transaction>(`/payments/transactions/${id}/refund`),
  packages: () => get<SessionPackage[]>('/payments/packages'),
  subscriptions: () => get<Subscription[]>('/payments/subscriptions'),
};
