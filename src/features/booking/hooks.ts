import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { bookingApi, type AvailabilityParams, type BookingRequest } from './api';

export function usePublicBusiness(slug: string) {
  return useQuery({ queryKey: ['public', slug], queryFn: () => bookingApi.business(slug), staleTime: 5 * 60_000 });
}

export function useAvailability(slug: string, params: AvailabilityParams | null) {
  return useQuery({
    queryKey: ['public', slug, 'availability', params],
    queryFn: () => bookingApi.availability(slug, params!),
    enabled: !!params,
    placeholderData: keepPreviousData,
  });
}

export function useHoldSlot(slug: string) {
  return useMutation({ mutationFn: (body: Parameters<typeof bookingApi.hold>[1]) => bookingApi.hold(slug, body) });
}

export function useValidateCoupon(slug: string) {
  return useMutation({ mutationFn: (code: string) => bookingApi.validateCoupon(slug, code) });
}

export function useConfirmBooking(slug: string) {
  return useMutation({ mutationFn: (body: BookingRequest) => bookingApi.book(slug, body) });
}
