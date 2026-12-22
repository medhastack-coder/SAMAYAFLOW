import { get, patch, post } from '@/services/api/client';
import type { Booking, BookingStatus, NewBookingInput } from '@/types/domain';

export const BOOKING_TABS = [
  ['upcoming', 'Upcoming'],
  ['pending', 'Pending'],
  ['confirmed', 'Confirmed'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
  ['noshow', 'No-show'],
  ['all', 'All'],
] as const;

export type BookingTab = (typeof BOOKING_TABS)[number][0];

export interface BookingListParams {
  tab?: BookingTab;
  q?: string;
  page?: number;
  perPage?: number;
  /** ISO datetime, inclusive */
  from?: string;
  /** ISO datetime, exclusive */
  to?: string;
  providerIds?: string;
  customerId?: string;
}

export interface BookingList {
  data: Booking[];
  total: number;
  counts: Record<BookingTab, number>;
}

export const bookingsApi = {
  list: (params: BookingListParams) => get<BookingList>('/bookings', params),
  get: (id: string) => get<Booking>(`/bookings/${id}`),
  setStatus: (id: string, status: BookingStatus) => patch<Booking>(`/bookings/${id}/status`, { status }),
  update: (id: string, body: { providerId?: string; notes?: string }) => patch<Booking>(`/bookings/${id}`, body),
  create: (body: NewBookingInput) => post<Booking>('/bookings', body),
};
