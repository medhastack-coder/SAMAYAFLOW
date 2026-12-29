import { get, patch, post, put } from '@/services/api/client';
import type { IconKey, Money, ServiceType } from '@/types/domain';

export type ServiceMode = 'in_person' | 'online' | 'phone';

export interface ServiceDuration {
  minutes: number;
  price: Money;
  isDefault: boolean;
}

/** What the business sets for a service. The names match the API contract. */
export interface ServiceInput {
  name: string;
  description: string | null;
  mode: ServiceMode;
  meetingDetails: string | null;
  color: string;
  icon: IconKey;
  durations: ServiceDuration[];
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  slotIntervalMinutes: number;
  requiresApproval: boolean;
  allowReschedule: boolean;
  maxReschedules: number;
  changeCutoffHours: number;
  providerIds: string[];
  locationIds: string[];
}

export interface CatalogService extends ServiceInput {
  id: string;
  type: ServiceType;
  active: boolean;
  archived: boolean;
}

export interface LocationInput {
  name: string;
  address: string | null;
  timeZone: string;
}

export interface Location extends LocationInput {
  id: string;
  archived: boolean;
}

type Data<T> = { data: T };
const unwrap = <T>(r: Data<T>) => r.data;

export const servicesApi = {
  list: () => get<Data<CatalogService[]>>('/services').then(unwrap),
  create: (body: ServiceInput) => post<Data<CatalogService>>('/services', body).then(unwrap),
  update: (id: string, body: ServiceInput) => put<Data<CatalogService>>(`/services/${id}`, body).then(unwrap),
  setActive: (id: string, active: boolean) => patch<Data<CatalogService>>(`/services/${id}/active`, { active }).then(unwrap),
  duplicate: (id: string) => post<Data<CatalogService>>(`/services/${id}/duplicate`).then(unwrap),
  archive: (id: string) => post<void>(`/services/${id}/archive`),
};

export const locationsApi = {
  list: () => get<Data<Location[]>>('/locations').then(unwrap),
  create: (body: LocationInput) => post<Data<Location>>('/locations', body).then(unwrap),
  update: (id: string, body: LocationInput) => put<Data<Location>>(`/locations/${id}`, body).then(unwrap),
  archive: (id: string) => post<void>(`/locations/${id}/archive`),
};

/** The length customers get unless they choose another */
export const defaultDuration = (s: CatalogService) => s.durations.find((d) => d.isDefault) ?? s.durations[0];
