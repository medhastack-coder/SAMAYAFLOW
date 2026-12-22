import { get, put } from '@/services/api/client';
import type { Availability } from '@/types/domain';

/** `memberId` is a team member id, or 'studio' for business hours. Staff can only read and write their own. */
export const availabilityApi = {
  get: (memberId: string) => get<Availability>(`/availability/${memberId}`),
  save: (memberId: string, body: Omit<Availability, 'memberId'>) => put<Availability>(`/availability/${memberId}`, body),
};
