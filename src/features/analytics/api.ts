import { get } from '@/services/api/client';

export interface AnalyticsOverview {
  statusCounts: { total: number; confirmed: number; pending: number; completed: number; cancelled: number; noshow: number };
  funnel: { label: string; value: number }[];
  sources: { name: string; value: number }[];
  revenueByService: { name: string; revenue: number }[];
  heatmap: { days: string[]; hours: number[]; values: number[][] };
  team: { id: string; name: string; bookings: number; completed: number; noShows: number; revenue: number; utilization: number }[];
}

export const analyticsApi = {
  overview: () => get<AnalyticsOverview>('/analytics/overview'),
};
