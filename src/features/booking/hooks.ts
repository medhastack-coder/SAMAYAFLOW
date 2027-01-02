import { useRef } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/services/api/client';
import { bookingApi, managedBookingApi, type BookingRequest, type DateRange, type HoldRequest, type ManagedBooking, type SlotSearch } from './api';

/** A wrong or old address will not start working on a second try */
const retryUnlessRefused = (count: number, err: Error) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2;

export function usePublicPage(slug: string) {
  return useQuery({ queryKey: ['public', slug], queryFn: () => bookingApi.page(slug), staleTime: 5 * 60_000, retry: retryUnlessRefused });
}

/** Where free times come from: a booking page, or the private link of a booking being moved */
export type SlotSource = { slug: string; search: SlotSearch } | { token: string };

/** Anyone may take a time at any moment, so an earlier look is shown only while the new one loads */
export function useSlots(source: SlotSource, range: DateRange) {
  return useQuery({
    queryKey: ['public-slots', source, range],
    queryFn: () => ('token' in source ? managedBookingApi.slots(source.token, range) : bookingApi.slots(source.slug, { ...source.search, ...range })),
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: retryUnlessRefused,
  });
}

/**
 * The same request keeps its key until it succeeds. If the answer is lost on a weak
 * connection, trying again returns the first result instead of a clash with itself.
 */
function useRequestKey() {
  const last = useRef<{ request: string; key: string } | null>(null);
  return {
    for(request: unknown) {
      const text = JSON.stringify(request);
      if (last.current?.request !== text) last.current = { request: text, key: crypto.randomUUID() };
      return last.current.key;
    },
    done() {
      last.current = null;
    },
  };
}

export function useHoldTime(slug: string) {
  const key = useRequestKey();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: HoldRequest) => bookingApi.hold(slug, body, key.for(body)),
    onSuccess: key.done,
    // The list on screen still offers the time someone else just took
    onError: () => qc.invalidateQueries({ queryKey: ['public-slots'] }),
  });
}

export function useBook(slug: string) {
  const key = useRequestKey();
  return useMutation({ mutationFn: (body: BookingRequest) => bookingApi.book(slug, body, key.for(body)), onSuccess: key.done });
}

const managedKey = (token: string) => ['managed-booking', token];

export function useManagedBooking(token: string) {
  return useQuery({ queryKey: managedKey(token), queryFn: () => managedBookingApi.get(token), enabled: !!token, retry: retryUnlessRefused });
}

function useManagedChange<V>(token: string, change: (vars: V) => Promise<ManagedBooking>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (booking) => qc.setQueryData(managedKey(token), booking),
    // A refusal usually means something changed meanwhile
    onError: () => Promise.all([qc.invalidateQueries({ queryKey: managedKey(token) }), qc.invalidateQueries({ queryKey: ['public-slots'] })]),
  });
}

export const useCancelManaged = (token: string) => useManagedChange(token, (reason: string | null) => managedBookingApi.cancel(token, reason));

export function useMoveManaged(token: string) {
  const key = useRequestKey();
  return useManagedChange(token, async (startAt: string) => {
    const booking = await managedBookingApi.move(token, startAt, key.for(startAt));
    key.done();
    return booking;
  });
}
