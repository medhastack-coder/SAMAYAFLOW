import { get } from '@/services/api/client';
import type { Booking, BookingStatus } from '@/types/domain';

export interface DashboardSummary {
  totalBookings: number;
  revenue: number;
  newCustomers: number;
  noShowRate: number;
  pending: number;
  statusCounts: Record<BookingStatus, number>;
  today: Booking[];
  upcoming: Booking[];
  team: { id: string; name: string; utilization: number }[];
}

export type RevenueRange = '12w' | '6m' | '1y';
export interface RevenuePoint {
  label: string;
  revenue: number;
  bookings: number;
}

export const dashboardApi = {
  summary: () => get<DashboardSummary>('/dashboard/summary'),
  revenue: (range: RevenueRange) => get<RevenuePoint[]>('/analytics/revenue', { range }),
};
