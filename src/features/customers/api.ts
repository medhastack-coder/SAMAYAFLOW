import { get, post, put } from '@/services/api/client';

export interface CustomerRecord {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  timeZone: string | null;
  source: string;
  bookingCount: number;
  createdAt: string;
}

export interface CustomerInput {
  name: string;
  email: string | null;
  phone: string | null;
}

export interface CustomerList {
  data: CustomerRecord[];
  meta: { page: number; perPage: number; total: number };
}

const SOURCES: Record<string, string> = { booking_page: 'Booking page', staff: 'Added by your team' };
export const sourceLabel = (source: string) => SOURCES[source] ?? source;

type Data<T> = { data: T };
const unwrap = <T>(r: Data<T>) => r.data;

export const customersApi = {
  list: (params: { q?: string; page?: number; perPage?: number }) => get<CustomerList>('/customers', params),
  get: (id: string) => get<Data<CustomerRecord>>(`/customers/${id}`).then(unwrap),
  create: (body: CustomerInput) => post<Data<CustomerRecord>>('/customers', body).then(unwrap),
  update: (id: string, body: CustomerInput) => put<Data<CustomerRecord>>(`/customers/${id}`, body).then(unwrap),
  anonymise: (id: string) => post<void>(`/customers/${id}/anonymise`, { confirm: true }),
};
