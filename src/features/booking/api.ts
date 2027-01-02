import { get, post } from '@/services/api/client';
import type { BookingStatus, IconKey, Money } from '@/types/domain';

/** The shapes in this file match the "Public" part of the API contract. */
export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  mode: 'in_person' | 'online' | 'phone';
  color: string;
  icon: IconKey;
  durations: { minutes: number; price: Money; isDefault: boolean }[];
  requiresApproval: boolean;
  providerIds: string[];
  /** Empty when the service has no place. With several, the visitor chooses one */
  locationIds: string[];
}

export interface PublicProvider {
  id: string;
  name: string;
  title: string | null;
  locationIds: string[];
}

export interface PublicLocation {
  id: string;
  name: string;
  address: string | null;
  timeZone: string;
}

export interface PublicPage {
  name: string;
  slug: string;
  headline: string | null;
  about: string | null;
  accentColor: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  timeZone: string;
  currency: string;
  seoTitle: string | null;
  seoDescription: string | null;
  termsVersion: string;
  services: PublicService[];
  providers: PublicProvider[];
  locations: PublicLocation[];
}

export interface Slot {
  startAt: string;
  endAt: string;
}

export interface DateRange {
  /** YYYY-MM-DD in `timeZone`, at most 31 days apart */
  from: string;
  to: string;
  timeZone: string;
}

export interface SlotSearch {
  serviceId: string;
  durationMinutes: number;
  /** Left out for any provider */
  providerId?: string;
  locationId?: string;
}

export interface Hold {
  holdId: string;
  holdToken: string;
  expiresAt: string;
  startAt: string;
  provider: { id: string; name: string };
}

export interface HoldRequest extends SlotSearch {
  startAt: string;
  /** An earlier hold to give up in the same step */
  replaces?: { holdId: string; holdToken: string };
}

export interface BookingRequest {
  holdId: string;
  holdToken: string;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  guests: string[];
  timeZone: string;
  termsVersion: string;
  marketingConsent: boolean;
}

export interface PublicBooking {
  reference: string;
  status: BookingStatus;
  startAt: string;
  endAt: string;
  /** The provider's zone */
  timeZone: string;
  serviceName: string;
  providerName: string;
  autoAssigned: boolean;
  location: { name: string; address: string | null } | null;
  /** Only when confirmed */
  meetingDetails: string | null;
  price: Money;
  businessName: string;
  businessSlug: string;
}

export interface ManagedBooking extends PublicBooking {
  canCancel: boolean;
  canReschedule: boolean;
  changeDeadline: string | null;
  reschedulesLeft: number;
}

type Data<T> = { data: T };
const unwrap = <T>(r: Data<T>) => r.data;
const withKey = (key: string) => ({ 'Idempotency-Key': key });
const withToken = (token: string) => ({ 'X-Manage-Token': token });

export const bookingApi = {
  page: (slug: string) => get<Data<PublicPage>>(`/public/${slug}`).then(unwrap),
  slots: (slug: string, params: SlotSearch & DateRange) => get<Data<Slot[]>>(`/public/${slug}/availability`, params).then(unwrap),
  hold: (slug: string, body: HoldRequest, key: string) => post<Data<Hold>>(`/public/${slug}/holds`, body, withKey(key)).then(unwrap),
  book: (slug: string, body: BookingRequest, key: string) => post<Data<PublicBooking & { manageToken: string }>>(`/public/${slug}/bookings`, body, withKey(key)).then(unwrap),
};

/** The private link in the customer's email. The token goes in a header, so it never appears in an address. */
export const managedBookingApi = {
  get: (token: string) => get<Data<ManagedBooking>>('/public-manage', undefined, withToken(token)).then(unwrap),
  slots: (token: string, range: DateRange) => get<Data<Slot[]>>('/public-manage/availability', range, withToken(token)).then(unwrap),
  cancel: (token: string, reason: string | null) => post<Data<ManagedBooking>>('/public-manage/cancel', { reason }, withToken(token)).then(unwrap),
  move: (token: string, startAt: string, key: string) => post<Data<ManagedBooking>>('/public-manage/reschedule', { startAt }, { ...withToken(token), ...withKey(key) }).then(unwrap),
};
