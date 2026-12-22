import { get, post } from '@/services/api/client';
import type { Service } from '@/types/domain';

export interface PublicProvider {
  id: string;
  name: string;
  role: string;
  services: string[];
  rating?: number;
  daysOff?: number[];
}

export interface PublicBusiness {
  business: {
    name: string;
    slug: string;
    address: string;
    rating: number;
    reviewCount: number;
    openUntil: string;
    about: string;
    hours: string;
    phone: string;
    website: string;
    reviews: { text: string; author: string }[];
  };
  services: Service[];
  providers: PublicProvider[];
}

export interface Slot {
  start: string;
  taken: boolean;
  seatsLeft?: number;
}

export interface AvailabilityParams {
  serviceId: string;
  providerId: string;
  duration: number;
  /** YYYY-MM */
  month: string;
}

export interface BookingRequest {
  holdId?: string;
  serviceId: string;
  providerId: string;
  start: string;
  duration: number;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  guests: string[];
  pay: 'full' | 'deposit';
  gateway: string;
  coupon?: string;
}

export const bookingApi = {
  business: (slug: string) => get<PublicBusiness>(`/public/${slug}`),
  availability: (slug: string, params: AvailabilityParams) => get<{ days: Record<string, Slot[]> }>(`/public/${slug}/availability`, params),
  hold: (slug: string, body: { serviceId: string; providerId: string; start: string; duration: number }) => post<{ holdId: string; expiresAt: string }>(`/public/${slug}/holds`, body),
  validateCoupon: (slug: string, code: string) => post<{ code: string; discount: number }>(`/public/${slug}/coupons`, { code }),
  book: (slug: string, body: BookingRequest) => post<{ reference: string; providerName: string; autoAssigned: boolean }>(`/public/${slug}/bookings`, body),
};
