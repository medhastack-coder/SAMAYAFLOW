import { StatusBadge } from '@/components/status-badge';
import { formatMoney } from '@/lib/format';
import type { Booking } from '../api';
import { STATUS_STYLES } from '@/design-system/status';

export function PaymentBadge({ booking: b }: { booking: Pick<Booking, 'paymentStatus' | 'price'> }) {
  const label = STATUS_STYLES[b.paymentStatus].label;
  return <StatusBadge status={b.paymentStatus} label={b.paymentStatus === 'free' ? label : `${formatMoney(b.price)} · ${label}`} />;
}

export function ServiceDot({ color }: { color: string }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />;
}
