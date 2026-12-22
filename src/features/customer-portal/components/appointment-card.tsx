import { motion } from 'motion/react';
import { toast } from 'sonner';
import { CalendarClock, MapPin, Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { AppIcon } from '@/components/icons';
import { StatusBadge } from '@/components/status-badge';
import { fadeUp } from '@/design-system/motion';
import { formatDate, formatTime, money } from '@/lib/format';
import { useCancelAppointment } from '../hooks';
import type { PortalAppointment } from '../api';

interface Props {
  appointment: PortalAppointment;
  onReschedule?: (a: PortalAppointment) => void;
}

export function AppointmentCard({ appointment: a, onReschedule }: Props) {
  const cancel = useCancelAppointment();
  const [confirm, confirmDialog] = useConfirm();
  const upcoming = new Date(a.start) > new Date() && (a.status === 'confirmed' || a.status === 'pending');
  const end = new Date(new Date(a.start).getTime() + a.duration * 60e3);

  const onCancel = async () => {
    const ok = await confirm({
      title: 'Cancel this appointment?',
      description: a.price > 0 ? 'You will get a full refund to your original payment method.' : 'Your session credit will be returned.',
      confirmLabel: 'Cancel appointment',
      destructive: true,
    });
    if (ok) cancel.mutate(a.id, { onSuccess: (r) => toast.success(r.refund ? 'Cancelled. Your refund is on its way.' : 'Appointment cancelled') });
  };

  return (
    <motion.div variants={fadeUp} layout className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex w-14 shrink-0 flex-col items-center rounded-lg border py-1.5 text-center">
        <span className="text-[11px] font-medium uppercase text-muted-foreground">{formatDate(a.start, { month: 'short' })}</span>
        <span className="text-xl font-bold leading-tight">{new Date(a.start).getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <AppIcon name={a.icon} className="size-4 text-muted-foreground" />
          <p className="font-medium">{a.service}</p>
          <StatusBadge status={a.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatDate(a.start, { weekday: 'short', month: 'short', day: 'numeric' })} · {formatTime(a.start)} – {formatTime(end)} · {a.provider}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
          {a.online ? <Video className="size-3.5" /> : <MapPin className="size-3.5" />}
          {a.location}
          <span className="mx-1">·</span>
          {a.usesPackage ? 'Package credit' : money(a.price, 'Free')}
        </p>
      </div>
      {upcoming && (
        <div className="flex gap-2">
          {onReschedule && (
            <Button variant="outline" size="sm" onClick={() => onReschedule(a)}>
              <CalendarClock />
              Reschedule
            </Button>
          )}
          <Button variant="ghost-destructive" size="sm" onClick={onCancel} disabled={cancel.isPending}>
            <X />
            Cancel
          </Button>
        </div>
      )}
      {confirmDialog}
    </motion.div>
  );
}
