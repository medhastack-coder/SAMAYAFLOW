import { get, patch, post, put } from '@/services/api/client';
import type { Service, ServiceInput } from '@/types/domain';

export type ServiceWithProviders = Service & { providerIds: string[] };

export const servicesApi = {
  list: () => get<ServiceWithProviders[]>('/services'),
  create: (body: ServiceInput) => post<Service>('/services', body),
  update: (id: string, body: ServiceInput) => put<Service>(`/services/${id}`, body),
  setActive: (id: string, active: boolean) => patch<Service>(`/services/${id}/active`, { active }),
  duplicate: (id: string) => post<Service>(`/services/${id}/duplicate`),
};
