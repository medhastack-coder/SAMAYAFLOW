import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardApi, type RevenueRange } from './api';

export function useDashboardSummary() {
  return useQuery({ queryKey: ['dashboard', 'summary'], queryFn: dashboardApi.summary });
}

export function useRevenue(range: RevenueRange) {
  return useQuery({ queryKey: ['analytics', 'revenue', range], queryFn: () => dashboardApi.revenue(range), placeholderData: keepPreviousData });
}
