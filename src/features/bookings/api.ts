import { get, patch, post, put } from '@/services/api/client';
import type { BookingStatus, IconKey, Money, PaymentStatus } from '@/types/domain';

export const BOOKING_TABS = [
  ['upcoming', 'Upcoming'],
  ['pending', 'Pending'],
  ['confirmed', 'Confirmed'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
  ['rejected', 'Rejected'],
  ['noshow', 'No-show'],
  ['all', 'All'],
] as const;

export type BookingTab = (typeof BOOKING_TABS)[number][0];

export type BookingAction = 'approve' | 'reject' | 'cancel' | 'complete' | 'noshow' | 'reschedule' | 'reassign' | 'record_payment';

/** The "Booking" shape in the API contract */
export interface Booking {
  id: string;
  /** The code people quote, such as SF-7KQ2M9 */
  reference: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  startAt: string;
  endAt: string;
  /** The provider's zone when it was booked */
  timeZone: string;
  durationMinutes: number;
  service: { id: string; name: string; color: string; icon: IconKey };
  provider: { id: string; name: string };
  location: { id: string; name: string; address: string | null } | null;
  customer: { id: string; name: string; email: string | null; phone: string | null } | null;
  guests: string[];
  price: Money;
  customerNotes: string | null;
  internalNotes: string | null;
  source: 'booking_page' | 'staff' | 'portal' | 'api';
  autoAssigned: boolean;
  /** What this member may do now. The server checks again */
  allowedActions: BookingAction[];
}

export interface BookingEvent {
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  actor: { type: 'user' | 'customer' | 'system' | 'platform_admin'; name: string | null };
  data: Record<string, unknown> | null;
  at: string;
}

export interface BookingDetail extends Booking {
  events: BookingEvent[];
}

export interface BookingListParams {
  tab?: BookingTab;
  q?: string;
  /** Starts at 1 */
  page?: number;
  /** At most 100, or 500 when `from` and `to` are at most 45 days apart */
  perPage?: number;
  /** ISO datetime, inclusive */
  from?: string;
  /** ISO datetime, exclusive */
  to?: string;
  providerIds?: string[];
  customerId?: string;
  newestFirst?: boolean;
}

export interface BookingList {
  data: Booking[];
  meta: { page: number; perPage: number; total: number; counts: Record<BookingTab, number> };
}

export interface NewBooking {
  customerId?: string;
  customer?: { name: string; email: string | null; phone: string | null };
  serviceId: string;
  providerId: string;
  locationId: string | null;
  durationMinutes: number;
  startAt: string;
  status: 'confirmed' | 'pending';
  internalNotes: string | null;
  overrideRules: boolean;
}

export interface MoveBooking {
  startAt: string;
  providerId: string;
  overrideRules: boolean;
}

export type VenuePayment = { received: true; method: 'cash' | 'upi' | 'card' | 'other'; reference: string | null } | { received: false };

export interface FreeTimesParams {
  serviceId: string;
  durationMinutes: number;
  providerId: string;
  locationId?: string;
  /** YYYY-MM-DD in `timeZone` */
  from: string;
  to: string;
  timeZone: string;
  /** The booking being moved, so its own time counts as free */
  excludeBookingId?: string;
}

type Data<T> = { data: T };
const unwrap = <T>(r: Data<T>) => r.data;

/** Lets the server recognise a repeated request, so one click never makes two bookings */
const once = () => ({ 'Idempotency-Key': crypto.randomUUID() });

export const bookingsApi = {
  list: ({ tab, from, to, providerIds, customerId, newestFirst, ...rest }: BookingListParams) =>
    get<BookingList>('/bookings', {
      ...rest,
      sort: newestFirst ? '-startAt' : undefined,
      'filter[tab]': tab,
      'filter[from]': from,
      'filter[to]': to,
      'filter[providerId]': providerIds?.length ? providerIds : undefined,
      'filter[customerId]': customerId,
    }),
  get: (id: string) => get<Data<BookingDetail>>(`/bookings/${id}`).then(unwrap),
  create: (body: NewBooking) => post<Data<BookingDetail>>('/bookings', body, once()).then(unwrap),
  setStatus: (id: string, status: BookingStatus) => patch<Data<BookingDetail>>(`/bookings/${id}/status`, { status }).then(unwrap),
  move: (id: string, body: MoveBooking) => post<Data<BookingDetail>>(`/bookings/${id}/reschedule`, body, once()).then(unwrap),
  saveNotes: (id: string, internalNotes: string | null) => patch<Data<BookingDetail>>(`/bookings/${id}`, { internalNotes }).then(unwrap),
  recordPayment: (id: string, body: VenuePayment) => put<Data<BookingDetail>>(`/bookings/${id}/venue-payment`, body).then(unwrap),
  freeTimes: (params: FreeTimesParams) => get<Data<{ startAt: string; endAt: string }[]>>('/staff-availability', params).then(unwrap),
};

export const customerName = (b: Pick<Booking, 'customer'>) => b.customer?.name ?? 'Customer';

export const PAYMENT_METHODS = { cash: 'Cash', upi: 'UPI', card: 'Card machine', other: 'Other' } as const;
