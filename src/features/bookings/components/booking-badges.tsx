import { StatusBadge } from '@/components/status-badge';
import { money } from '@/lib/format';
import type { Booking } from '@/types/domain';

export function PaymentBadge({ booking }: { booking: Pick<Booking, 'paid' | 'amount'> }) {
  return <StatusBadge status={booking.paid} label={booking.paid === 'free' ? 'Free' : `${money(booking.amount)} · ${booking.paid}`} />;
}

export function ServiceDot({ color }: { color: string }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />;
}
