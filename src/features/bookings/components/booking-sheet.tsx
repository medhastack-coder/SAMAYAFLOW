import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Calendar, CalendarClock, CalendarX, Check, CheckCheck, Clock, IndianRupee, MapPin, Repeat, Undo2, User, UserX, X, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/misc';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Timeline } from '@/components/timeline';
import { UserAvatar } from '@/components/user-avatar';
import { ErrorState } from '@/components/query-state';
import { useSession } from '@/features/auth/hooks';
import { detectedTimeZone, formatDate, formatRange, formatTime } from '@/lib/format';
import { stagger, fadeUp } from '@/design-system/motion';
import { P } from '@/modules/permissions';
import { useUiStore } from '@/stores/ui-store';
import type { BookingStatus } from '@/types/domain';
import { customerName, PAYMENT_METHODS as METHODS, type BookingAction, type BookingDetail, type BookingEvent } from '../api';
import { useBooking, useRecordPayment, useSaveNotes, useSetBookingStatus } from '../hooks';
import { PaymentBadge } from './booking-badges';
import { MoveDialog } from './move-dialog';
import { PaymentDialog } from './payment-dialog';

/** The buttons, in order. The server says which of them this person may use now. */
const ACTIONS: { id: BookingAction; label: string; icon: LucideIcon; variant: 'default' | 'outline' | 'destructive'; status?: BookingStatus }[] = [
  { id: 'approve', label: 'Approve', icon: Check, variant: 'default', status: 'confirmed' },
  { id: 'reject', label: 'Reject', icon: X, variant: 'outline', status: 'rejected' },
  { id: 'complete', label: 'Mark completed', icon: CheckCheck, variant: 'default', status: 'completed' },
  { id: 'noshow', label: 'Mark no-show', icon: UserX, variant: 'outline', status: 'noshow' },
  { id: 'reschedule', label: 'Move', icon: CalendarClock, variant: 'outline' },
  { id: 'record_payment', label: 'Record payment', icon: IndianRupee, variant: 'outline' },
  { id: 'cancel', label: 'Cancel booking', icon: CalendarX, variant: 'destructive', status: 'cancelled' },
];

const when = (iso: unknown) => (typeof iso === 'string' ? `${formatDate(iso)}, ${formatTime(iso)}` : '');

const EVENT: Record<string, (e: BookingEvent) => string> = {
  held: () => 'Time held',
  created: () => 'Booked',
  submitted: () => 'Booked online',
  confirmed: () => 'Approved',
  rejected: () => 'Rejected',
  cancelled: () => 'Cancelled',
  completed: () => 'Marked as completed',
  noshow: () => 'Marked as no-show',
  expired: () => 'Expired, because nobody answered in time',
  rescheduled: ({ data }) => `Moved from ${when((data?.from as { startAt?: string })?.startAt)} to ${when((data?.to as { startAt?: string })?.startAt)}`,
  reassigned: () => 'Given to another provider',
  notes_changed: () => 'Internal note changed',
  payment_received: ({ data }) => ['Payment received', METHODS[data?.method as keyof typeof METHODS], data?.reference].filter(Boolean).join(' · '),
  payment_undone: () => 'Payment undone',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section variants={fadeUp} className="mt-6">
      <h4 className="mb-2 text-sm font-medium">{title}</h4>
      {children}
    </motion.section>
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="mt-1.5 flex items-start gap-2 text-sm text-muted-foreground">
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function Notes({ b }: { b: BookingDetail }) {
  const save = useSaveNotes();
  const [note, setNote] = useState(b.internalNotes ?? '');
  return (
    <>
      <Textarea rows={3} maxLength={5000} aria-label="Internal note" placeholder="Only your team sees this" value={note} onChange={(e) => setNote(e.target.value)} />
      {note !== (b.internalNotes ?? '') && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex justify-end">
          <Button size="sm" disabled={save.isPending} onClick={() => save.mutate({ id: b.id, notes: note })}>
            Save note
          </Button>
        </motion.div>
      )}
    </>
  );
}

function Details({ b, canManage, canOpenCustomer }: { b: BookingDetail; canManage: boolean; canOpenCustomer: boolean }) {
  const openCustomer = useUiStore((s) => s.openCustomer);
  return (
    <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
      <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
        <StatusBadge status={b.status} />
        <PaymentBadge booking={b} />
      </motion.div>
      <motion.div variants={fadeUp} className="mt-4 rounded-lg border border-l-[3px] p-4" style={{ borderLeftColor: b.service.color }}>
        <p className="font-semibold">{b.service.name}</p>
        <Fact icon={Calendar}>{formatDate(b.startAt, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</Fact>
        <Fact icon={Clock}>
          {formatRange(b.startAt, b.endAt)} ({b.durationMinutes} min)
          {b.timeZone !== detectedTimeZone() && ` · ${formatTime(b.startAt, { timeZone: b.timeZone })} in ${b.timeZone.replace(/_/g, ' ')}`}
        </Fact>
        <Fact icon={User}>
          {b.provider.name}
          {b.autoAssigned && ' (chosen automatically)'}
        </Fact>
        {b.location && <Fact icon={MapPin}>{[b.location.name, b.location.address].filter(Boolean).join(', ')}</Fact>}
      </motion.div>

      {b.customer && (
        <Section title="Customer">
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <UserAvatar name={b.customer.name} className="size-10 text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{b.customer.name}</p>
              <p className="truncate text-xs text-muted-foreground">{[b.customer.email, b.customer.phone].filter(Boolean).join(' · ') || 'No contact details'}</p>
            </div>
            {canOpenCustomer && (
              <Button variant="ghost" size="sm" onClick={() => openCustomer(b.customer!.id)}>
                View
              </Button>
            )}
          </div>
          {b.guests.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Guests: {b.guests.join(', ')}</p>}
        </Section>
      )}

      {b.customerNotes && (
        <Section title="Note from the customer">
          <p className="whitespace-pre-line rounded-lg border p-3 text-sm">{b.customerNotes}</p>
        </Section>
      )}

      {(canManage || b.internalNotes) && (
        <Section title="Internal note">{canManage ? <Notes key={b.internalNotes} b={b} /> : <p className="whitespace-pre-line rounded-lg border p-3 text-sm">{b.internalNotes}</p>}</Section>
      )}

      <Section title="History">
        <Timeline
          items={b.events.map((e, i) => ({
            id: String(i),
            content: (
              <>
                <p className="text-sm">{EVENT[e.type]?.(e) ?? e.type}</p>
                <p className="text-xs text-muted-foreground">{[e.actor.name, when(e.at)].filter(Boolean).join(' · ')}</p>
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
  const permissions = useSession().data?.permissions ?? [];
  const canManage = permissions.includes(P.bookingsManage);
  const booking = useBooking(id);
  const setStatus = useSetBookingStatus();
  const payment = useRecordPayment();
  const [confirm, confirmDialog] = useConfirm();
  const [dialog, setDialog] = useState<'move' | 'pay' | null>(null);
  const b = booking.data;

  const run = async (a: (typeof ACTIONS)[number]) => {
    if (!b) return;
    if (a.id === 'cancel' && !(await confirm({ title: `Cancel ${customerName(b)}'s booking?`, description: 'The time becomes free again. You cannot undo this.', confirmLabel: 'Cancel booking', destructive: true }))) return;
    if (a.status) return setStatus.mutate({ id: b.id, status: a.status });
    if (a.id === 'reschedule') return setDialog('move');
    if (b.paymentStatus !== 'paid') return setDialog('pay');
    if (await confirm({ title: 'Undo this payment?', description: 'The booking goes back to unpaid. You can only do this on the day the payment was recorded.', confirmLabel: 'Undo payment', destructive: true })) payment.mutate({ id: b.id, received: false });
  };

  const actions = b ? ACTIONS.filter((a) => b.allowedActions.includes(a.id)) : [];
  const canRebook = canManage && !!b?.customer && !!b && !['pending', 'confirmed'].includes(b.status);

  return (
    <>
      <Sheet open={!!id} onOpenChange={(o) => !o && openBooking(null)}>
        <SheetContent>
          <div className="p-6 pb-4">
            <SheetTitle>Booking details</SheetTitle>
            <SheetDescription className="font-mono">{b?.reference ?? 'Loading…'}</SheetDescription>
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
            {b && <Details key={b.id} b={b} canManage={canManage} canOpenCustomer={permissions.includes(P.customersView)} />}
          </div>
          {(actions.length > 0 || canRebook) && (
            <div className="grid grid-cols-2 gap-2 border-t p-4">
              {actions.map((a) => {
                const undo = a.id === 'record_payment' && b?.paymentStatus === 'paid';
                const Icon = undo ? Undo2 : a.icon;
                return (
                  <Button key={a.id} variant={a.variant} disabled={setStatus.isPending || payment.isPending} onClick={() => void run(a)} className={a.id === 'reject' ? 'text-destructive' : undefined}>
                    <Icon />
                    {undo ? 'Undo payment' : a.label}
                  </Button>
                );
              })}
              {canRebook && b?.customer && (
                <Button variant="outline" onClick={() => setNewBookingOpen(true, b.customer)}>
                  <Repeat />
                  Book again
                </Button>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
      {b && <MoveDialog booking={b} open={dialog === 'move'} onClose={() => setDialog(null)} />}
      {b && <PaymentDialog booking={b} open={dialog === 'pay'} onClose={() => setDialog(null)} />}
      {confirmDialog}
    </>
  );
}
