import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from './api';

export function useAnalyticsOverview() {
  return useQuery({ queryKey: ['analytics', 'overview'], queryFn: analyticsApi.overview });
}
