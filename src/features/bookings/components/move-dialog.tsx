import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { NativeSelect } from '@/components/ui/input';
import { useProviders } from '@/features/team/hooks';
import { formatDate, formatTime, toDateKey } from '@/lib/format';
import { ApiError } from '@/services/api/client';
import { customerName, type Booking } from '../api';
import { useMoveBooking } from '../hooks';
import { TimePicker, type ChosenTime } from './time-picker';

function MoveForm({ b, onDone }: { b: Booking; onDone: () => void }) {
  const team = useProviders();
  const move = useMoveBooking();
  const [providerId, setProviderId] = useState(b.provider.id);
  const [time, setTime] = useState<ChosenTime>({ date: toDateKey(new Date(b.startAt)), startAt: b.startAt, anyTime: false });
  const people = team.data?.filter((p) => p.id === b.provider.id || (p.serviceIds.includes(b.service.id) && (time.anyTime || p.acceptingBookings) && (!b.location || p.locationIds.includes(b.location.id)))) ?? [];
  const same = providerId === b.provider.id && time.startAt !== null && Date.parse(time.startAt) === Date.parse(b.startAt);
  const error = move.error instanceof ApiError ? (move.error.fields?.startAt ?? move.error.fields?.providerId ?? move.error.message) : undefined;

  return (
    <div className="mt-5 grid gap-4">
      <Field label="Provider" htmlFor="mv-provider">
        <NativeSelect id="mv-provider" value={providerId} onChange={(e) => (setProviderId(e.target.value), move.reset())}>
          {(people.length ? people : [b.provider]).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <TimePicker
        search={{ serviceId: b.service.id, durationMinutes: b.durationMinutes, providerId, locationId: b.location?.id, excludeBookingId: b.id }}
        value={time}
        onChange={(t) => (setTime(t), move.reset())}
        error={error}
      />
      <DialogFooter className="pt-2">
        <Button variant="outline" onClick={onDone}>
          Keep as it is
        </Button>
        <Button disabled={!time.startAt || same || move.isPending} onClick={() => time.startAt && move.mutate({ id: b.id, startAt: time.startAt, providerId, overrideRules: time.anyTime }, { onSuccess: onDone })}>
          {move.isPending && <LoaderCircle className="animate-spin" />}
          Move booking
        </Button>
      </DialogFooter>
    </div>
  );
}

/** Changes the time, the provider, or both. */
export function MoveDialog({ booking: b, open, onClose }: { booking: Booking; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Move {customerName(b)}'s booking</DialogTitle>
          <DialogDescription>
            Now {formatDate(b.startAt, { weekday: 'short', month: 'short', day: 'numeric' })} at {formatTime(b.startAt)} with {b.provider.name}. The length and price stay the same.
          </DialogDescription>
        </DialogHeader>
        <MoveForm b={b} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}
