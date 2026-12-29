import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BookingStatus } from '@/types/domain';
import { bookingsApi, customerName, type BookingDetail, type BookingListParams, type FreeTimesParams, type MoveBooking, type VenuePayment } from './api';

export const bookingKeys = {
  all: ['bookings'] as const,
  list: (p: BookingListParams) => ['bookings', 'list', p] as const,
  detail: (id: string) => ['bookings', 'detail', id] as const,
  freeTimes: (p: FreeTimesParams) => ['bookings', 'free-times', p] as const,
};

export function useBookings(params: BookingListParams, enabled = true) {
  return useQuery({
    queryKey: bookingKeys.list(params),
    queryFn: () => bookingsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBooking(id: string | null) {
  return useQuery({ queryKey: bookingKeys.detail(id ?? ''), queryFn: () => bookingsApi.get(id!), enabled: !!id });
}

/** Free times change whenever anyone books, so they are never reused from an earlier look */
export function useFreeTimes(params: FreeTimesParams, enabled = true) {
  return useQuery({ queryKey: bookingKeys.freeTimes(params), queryFn: () => bookingsApi.freeTimes(params), enabled, staleTime: 0, gcTime: 0 });
}

/** Number of bookings waiting for approval (sidebar badge) */
export function usePendingCount(enabled = true) {
  const q = useBookings({ tab: 'pending', perPage: 1 }, enabled);
  return q.data?.meta.counts.pending ?? 0;
}

const STATUS_MESSAGE: Partial<Record<BookingStatus, string>> = {
  confirmed: 'Booking approved',
  rejected: 'Booking rejected. The time is free again.',
  cancelled: 'Booking cancelled. The time is free again.',
  completed: 'Marked as completed',
  noshow: 'Marked as no-show',
};

/** Refresh everything a booking change can affect */
function useRefresh() {
  const qc = useQueryClient();
  return () => Promise.all(['bookings', 'dashboard', 'customers', 'analytics'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

function useBookingMutation<V>(mutationFn: (vars: V) => Promise<BookingDetail>, message: (b: BookingDetail, vars: V) => string, showErrors = true) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn,
    onSuccess: (b, vars) => {
      toast.success(message(b, vars));
      return refresh();
    },
    // A refused change usually means someone else got there first, so show the current state
    onError: showErrors ? (e: Error) => (toast.error(e.message), void refresh()) : () => void refresh(),
  });
}

export const useSetBookingStatus = () =>
  useBookingMutation(({ id, status }: { id: string; status: BookingStatus }) => bookingsApi.setStatus(id, status), (b) => STATUS_MESSAGE[b.status] ?? 'Booking updated');

export const useSaveNotes = () => useBookingMutation(({ id, notes }: { id: string; notes: string }) => bookingsApi.saveNotes(id, notes.trim() || null), () => 'Note saved');

export const useRecordPayment = () =>
  useBookingMutation(({ id, ...body }: { id: string } & VenuePayment) => bookingsApi.recordPayment(id, body), (_b, v) => (v.received ? 'Payment recorded' : 'Payment undone'));

/** The dialog shows its own errors beside the field */
export const useMoveBooking = () => useBookingMutation(({ id, ...body }: { id: string } & MoveBooking) => bookingsApi.move(id, body), (b) => `Booking moved for ${customerName(b)}`, false);

export const useCreateBooking = () => useBookingMutation(bookingsApi.create, (b) => `Booking created for ${customerName(b)}`, false);
