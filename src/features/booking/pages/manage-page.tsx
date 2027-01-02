import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import { LoaderCircle, Unlink } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/misc';
import { detectedTimeZone } from '@/lib/format';
import { ApiError } from '@/services/api/client';
import type { ManagedBooking } from '../api';
import { useCancelManaged, useManagedBooking, useMoveManaged } from '../hooks';
import { fmtDate, fmtTime } from '../time';
import { AddToCalendar, BookingFacts } from '../components/booking-facts';
import { PublicShell } from '../components/public-shell';
import { SlotPicker, type PickedTime } from '../components/slot-picker';

/** Opened from the customer's email: /manage#<token>. The part after "#" is never sent to a web server. */
export default function ManagePage() {
  const token = useLocation().hash.slice(1);
  const query = useManagedBooking(token);

  useEffect(() => {
    document.title = 'Your booking';
  }, []);

  const badLink = !token || (query.error instanceof ApiError && (query.error.status === 401 || query.error.status === 404));
  return (
    <PublicShell title={query.data?.businessName ?? 'Your booking'}>
      <div className="mx-auto max-w-2xl">
        {query.data ? (
          <Booking key={token} token={token} booking={query.data} />
        ) : badLink ? (
          <EmptyState icon={Unlink}>
            <h1 className="font-medium text-foreground">This link does not work</h1>
            <p>It may be incomplete or too old. Open it again from your booking email, or contact the business.</p>
          </EmptyState>
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
        ) : (
          <Skeleton className="h-96 rounded-xl" />
        )}
      </div>
    </PublicShell>
  );
}

const STATUS_TEXT: Partial<Record<ManagedBooking['status'], string>> = {
  pending: 'The business still has to approve your request. The time is kept for you meanwhile.',
  cancelled: 'This booking is cancelled.',
  rejected: 'The business could not accept this request.',
  expired: 'The business did not answer this request in time.',
};

function Booking({ token, booking: b }: { token: string; booking: ManagedBooking }) {
  const clock = { tz: detectedTimeZone(), hour12: true };
  const [open, setOpen] = useState<'move' | 'cancel' | null>(null);
  const waiting = b.status === 'pending' || b.status === 'confirmed';
  const deadline = b.changeDeadline && `${fmtDate(b.changeDeadline, clock.tz, { weekday: 'short', day: 'numeric', month: 'short' })} at ${fmtTime(b.changeDeadline, clock)}`;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle>Your booking</CardTitle>
        <StatusBadge status={b.status} />
      </CardHeader>
      <CardContent className="space-y-5">
        {STATUS_TEXT[b.status] && <p className="text-sm text-muted-foreground">{STATUS_TEXT[b.status]}</p>}
        <BookingFacts booking={b} clock={clock} />
        {b.changeDeadline && (
          <p className="text-sm text-muted-foreground">
            {b.canCancel
              ? `You can ${b.canReschedule ? 'move or cancel' : 'cancel'} online until ${deadline}.`
              : `Online changes closed on ${deadline}. To change something, contact ${b.businessName}.`}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {b.canReschedule && <Button onClick={() => setOpen('move')}>Move booking</Button>}
          {b.canCancel && (
            <Button variant="outline" onClick={() => setOpen('cancel')}>
              Cancel booking
            </Button>
          )}
          {b.status === 'confirmed' && b.changeDeadline && <AddToCalendar booking={b} />}
          {!waiting && (
            <Button asChild>
              <Link to={`/book/${b.businessSlug}`}>Book again</Link>
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Reference <span className="font-mono text-foreground">{b.reference}</span> · This page is private. Anyone with its link can change your booking.
        </p>
      </CardContent>
      <Dialog open={open === 'move'} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          <MoveForm token={token} b={b} onDone={() => setOpen(null)} />
        </DialogContent>
      </Dialog>
      <Dialog open={open === 'cancel'} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-md">
          <CancelForm token={token} onDone={() => setOpen(null)} />
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function MoveForm({ token, b, onDone }: { token: string; b: ManagedBooking; onDone: () => void }) {
  const move = useMoveManaged(token);
  const [time, setTime] = useState<PickedTime>({ tz: detectedTimeZone(), hour12: true, date: null, startAt: null });
  const save = () =>
    time.startAt &&
    move.mutate(time.startAt, {
      onSuccess: (after) => {
        toast.success(after.status === 'pending' ? 'New time requested. The business has to approve it.' : 'Your booking has moved.');
        onDone();
      },
      onError: (err) => {
        toast.error(err.message);
        setTime((t) => ({ ...t, startAt: null }));
      },
    });
  return (
    <>
      <DialogHeader>
        <DialogTitle>Move your booking</DialogTitle>
        <DialogDescription>
          Now {fmtDate(b.startAt, time.tz)} at {fmtTime(b.startAt, time)}, with {b.providerName}. You can move it {b.reschedulesLeft === 1 ? 'once more' : `${b.reschedulesLeft} more times`}.
        </DialogDescription>
      </DialogHeader>
      <div className="mt-5">
        <SlotPicker source={{ token }} value={time} onChange={(patch) => setTime((t) => ({ ...t, ...patch }))} businessZone={b.timeZone} />
      </div>
      <DialogFooter className="mt-6">
        <Button variant="outline" onClick={onDone}>
          Keep this time
        </Button>
        <Button disabled={!time.startAt || move.isPending} onClick={save}>
          {move.isPending && <LoaderCircle className="animate-spin" />}
          Move booking
        </Button>
      </DialogFooter>
    </>
  );
}

function CancelForm({ token, onDone }: { token: string; onDone: () => void }) {
  const cancel = useCancelManaged(token);
  const [reason, setReason] = useState('');
  return (
    <>
      <DialogHeader>
        <DialogTitle>Cancel this booking?</DialogTitle>
        <DialogDescription>The time becomes free for others at once. This cannot be undone.</DialogDescription>
      </DialogHeader>
      <div className="mt-5">
        <Field label={<>Reason <span className="font-normal text-muted-foreground">(optional)</span></>} htmlFor="c-reason">
          <Textarea id="c-reason" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
      <DialogFooter className="mt-6">
        <Button variant="outline" onClick={onDone}>
          Keep booking
        </Button>
        <Button
          variant="destructive"
          disabled={cancel.isPending}
          onClick={() => cancel.mutate(reason.trim() || null, { onSuccess: () => (toast.success('Your booking is cancelled.'), onDone()), onError: (err) => toast.error(err.message) })}
        >
          {cancel.isPending && <LoaderCircle className="animate-spin" />}
          Cancel booking
        </Button>
      </DialogFooter>
    </>
  );
}
