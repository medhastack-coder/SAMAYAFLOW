import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Calendar, CalendarClock, CalendarX, Check, CheckCheck, Clock, FileDown, MapPin, Repeat, UserX, X, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect, Textarea } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/misc';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Timeline } from '@/components/timeline';
import { UserAvatar } from '@/components/user-avatar';
import { ErrorState } from '@/components/query-state';
import { useSession } from '@/features/auth/hooks';
import { useProviders } from '@/features/team/hooks';
import { formatDate, formatRange, formatTime } from '@/lib/format';
import { stagger, fadeUp } from '@/design-system/motion';
import { useUiStore } from '@/stores/ui-store';
import type { Booking, BookingStatus } from '@/types/domain';
import { useBooking, useSetBookingStatus, useUpdateBooking } from '../hooks';
import { PaymentBadge } from './booking-badges';

type Action = { id: string; label: string; icon: LucideIcon; variant: 'default' | 'outline' | 'destructive'; status?: BookingStatus };

function actionsFor(b: Booking, staffOnly: boolean): Action[] {
  if (staffOnly) {
    return b.status === 'confirmed'
      ? [
          { id: 'complete', label: 'Mark completed', icon: CheckCheck, variant: 'default', status: 'completed' },
          { id: 'noshow', label: 'Mark no-show', icon: UserX, variant: 'outline', status: 'noshow' },
        ]
      : [];
  }
  if (b.status === 'pending')
    return [
      { id: 'approve', label: 'Approve', icon: Check, variant: 'default', status: 'confirmed' },
      { id: 'reject', label: 'Reject', icon: X, variant: 'outline', status: 'rejected' },
    ];
  if (b.status === 'confirmed')
    return [
      { id: 'reschedule', label: 'Reschedule', icon: CalendarClock, variant: 'outline' },
      { id: 'complete', label: 'Mark completed', icon: CheckCheck, variant: 'outline', status: 'completed' },
      { id: 'noshow', label: 'Mark no-show', icon: UserX, variant: 'outline', status: 'noshow' },
      { id: 'cancel', label: 'Cancel booking', icon: CalendarX, variant: 'destructive', status: 'cancelled' },
    ];
  return [
    { id: 'rebook', label: 'Book again', icon: Repeat, variant: 'outline' },
    { id: 'invoice', label: 'Download invoice', icon: FileDown, variant: 'outline' },
  ];
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section variants={fadeUp} className="mt-6">
      <h4 className="mb-2 text-sm font-medium">{title}</h4>
      {children}
    </motion.section>
  );
}

function Details({ b, staffOnly }: { b: Booking; staffOnly: boolean }) {
  const openCustomer = useUiStore((s) => s.openCustomer);
  const team = useProviders();
  const update = useUpdateBooking();
  const [note, setNote] = useState(b.notes);
  const eligible = team.data?.filter((t) => t.serviceIds.includes(b.service.id)) ?? [];

  return (
    <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
      <motion.div variants={fadeUp} className="flex items-center gap-2">
        <StatusBadge status={b.status} />
        <PaymentBadge booking={b} />
      </motion.div>
      <motion.div variants={fadeUp} className="mt-4 rounded-lg border border-l-[3px] p-4" style={{ borderLeftColor: b.service.color }}>
        <p className="font-semibold">{b.service.name}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="size-4" />
          {formatDate(b.start, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="size-4" />
          {formatRange(b.start, b.end)} ({b.service.duration} min)
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="size-4" />
          {b.service.location}
        </p>
      </motion.div>

      <Section title="Customer">
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <UserAvatar name={b.customer.name} className="size-10 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{b.customer.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {b.customer.email} · {b.customer.phone}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => openCustomer(b.customer.id)}>
            View
          </Button>
        </div>
      </Section>

      <Section title="Provider">
        {staffOnly ? (
          <p className="text-sm">{b.provider.name}</p>
        ) : (
          <NativeSelect aria-label="Provider" value={b.provider.id} disabled={update.isPending} onChange={(e) => update.mutate({ id: b.id, providerId: e.target.value })}>
            {(eligible.length ? eligible : [b.provider]).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Section>

      <Section title="Booking answers">
        <dl className="divide-y text-sm">
          {Object.entries(b.answers).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Internal note">
        <Textarea rows={3} placeholder="Only visible to staff" value={note} onChange={(e) => setNote(e.target.value)} />
        {note !== b.notes && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex justify-end">
            <Button size="sm" disabled={update.isPending} onClick={() => update.mutate({ id: b.id, notes: note })}>
              Save note
            </Button>
          </motion.div>
        )}
      </Section>

      <Section title="History">
        <Timeline
          items={b.history.map((h, i) => ({
            id: String(i),
            content: (
              <>
                <p className="text-sm">{h.label}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(h.at)} · {formatTime(h.at)}
                </p>
              </>
            ),
          }))}
        />
      </Section>
    </motion.div>
  );
}

/** Side sheet with everything about one booking, opened from any list or calendar. */
export function BookingSheet() {
  const id = useUiStore((s) => s.bookingId);
  const openBooking = useUiStore((s) => s.openBooking);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const { data: session } = useSession();
  const staffOnly = session?.role === 'staff';
  const booking = useBooking(id);
  const setStatus = useSetBookingStatus();
  const [confirm, confirmDialog] = useConfirm();
  const b = booking.data;

  const run = async (a: Action) => {
    if (!b) return;
    if (a.id === 'cancel' && !(await confirm({ title: `Cancel ${b.customer.name}'s booking?`, description: 'The customer is notified and the slot becomes available again.', confirmLabel: 'Cancel booking', destructive: true }))) return;
    if (a.status) return setStatus.mutate({ id: b.id, status: a.status });
    if (a.id === 'reschedule') toast.info('Reschedule link sent to the customer');
    if (a.id === 'rebook') setNewBookingOpen(true);
    if (a.id === 'invoice') toast.info(`Invoice INV-${b.id.slice(3)}.pdf generated`);
  };

  const actions = b ? actionsFor(b, staffOnly) : [];

  return (
    <>
      <Sheet open={!!id} onOpenChange={(o) => !o && openBooking(null)}>
        <SheetContent>
          <div className="p-6 pb-4">
            <SheetTitle>Booking details</SheetTitle>
            <SheetDescription className="font-mono">{id}</SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {booking.isPending && (
              <div className="space-y-3">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-28" />
                <Skeleton className="h-16" />
                <Skeleton className="h-40" />
              </div>
            )}
            {booking.isError && <ErrorState message={booking.error.message} onRetry={() => booking.refetch()} />}
            {b && <Details key={`${b.id}-${b.notes}`} b={b} staffOnly={staffOnly} />}
          </div>
          {actions.length > 0 && (
            <div className="grid grid-cols-2 gap-2 border-t p-4">
              {actions.map((a) => (
                <Button key={a.id} variant={a.variant} disabled={setStatus.isPending} onClick={() => run(a)} className={a.id === 'reject' ? 'text-destructive' : undefined}>
                  <a.icon />
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
      {confirmDialog}
    </>
  );
}
