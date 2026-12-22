import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Booking, BookingStatus } from '@/types/domain';
import { bookingsApi, type BookingListParams } from './api';

export const bookingKeys = {
  all: ['bookings'] as const,
  list: (p: BookingListParams) => ['bookings', 'list', p] as const,
  detail: (id: string) => ['bookings', 'detail', id] as const,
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

/** Number of bookings waiting for approval (sidebar badge) */
export function usePendingCount(enabled = true) {
  const q = useBookings({ tab: 'pending', perPage: 1 }, enabled);
  return q.data?.counts.pending ?? 0;
}

const STATUS_MESSAGE: Partial<Record<BookingStatus, (b: Booking) => string>> = {
  confirmed: (b) => `Approved. A confirmation was sent to ${b.customer.name}.`,
  rejected: () => 'Booking rejected and the customer was notified.',
  cancelled: () => 'Booking cancelled. The slot is available again.',
  completed: () => 'Marked as completed. Feedback request queued.',
  noshow: () => 'Marked as no-show. Follow-up workflow triggered.',
};

/** Invalidate everything a booking change can affect */
function useInvalidateBookings() {
  const qc = useQueryClient();
  return () => Promise.all(['bookings', 'dashboard', 'customers', 'analytics'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function useSetBookingStatus() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) => bookingsApi.setStatus(id, status),
    onSuccess: (b) => {
      toast.success(STATUS_MESSAGE[b.status]?.(b) ?? 'Booking updated');
      return invalidate();
    },
  });
}

export function useUpdateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; providerId?: string; notes?: string }) => bookingsApi.update(id, body),
    onSuccess: (_b, vars) => {
      if (vars.providerId) toast.info(`Reassigned to ${_b.provider.name}. Customer and provider notified.`);
      else toast.success('Note saved');
      return invalidate();
    },
  });
}

export function useCreateBooking() {
  const invalidate = useInvalidateBookings();
  return useMutation({
    mutationFn: bookingsApi.create,
    onSuccess: (b) => {
      toast.success(`Booking created for ${b.customer.name}`);
      return invalidate();
    },
  });
}
