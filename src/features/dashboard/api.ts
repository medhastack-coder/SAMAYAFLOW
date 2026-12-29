import { get } from '@/services/api/client';
import type { Booking } from '@/features/bookings/api';
import type { BookingStatus } from '@/types/domain';

/** Counts cover the current calendar month in the workspace's time zone */
export interface DashboardSummary {
  today: Booking[];
  upcoming: Booking[];
  statusCounts: Partial<Record<BookingStatus, number>>;
  newCustomers: number;
  /** From 0 to 1, or null before any visit is completed or missed */
  noShowRate: number | null;
  /** YYYY-MM-DD */
  periodStart: string;
  periodEnd: string;
}

export const dashboardApi = {
  summary: () => get<{ data: DashboardSummary }>('/dashboard/summary').then((r) => r.data),
};
