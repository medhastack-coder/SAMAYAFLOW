import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/misc';
import { addDays, formatDate, formatTime, startOfDay, toDateKey } from '@/lib/format';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { useReschedule, useRescheduleSlots } from '../hooks';
import type { PortalAppointment } from '../api';

interface Props {
  appointment: PortalAppointment | null;
  onClose: () => void;
}

export function RescheduleDialog({ appointment, onClose }: Props) {
  return (
    <Dialog open={!!appointment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">{appointment && <Picker key={appointment.id} appointment={appointment} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Picker({ appointment, onDone }: { appointment: PortalAppointment; onDone: () => void }) {
  const tomorrow = addDays(startOfDay(new Date()), 1);
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(toDateKey(tomorrow));
  const [picked, setPicked] = useState<string | null>(null);
  const slots = useRescheduleSlots(appointment.id, day);
  const reschedule = useReschedule();
  const days = Array.from({ length: 5 }, (_, i) => addDays(tomorrow, offset + i));

  const save = () =>
    picked &&
    reschedule.mutate(
      { id: appointment.id, start: picked },
      {
        onSuccess: () => {
          toast.success(`Moved to ${formatDate(picked, { weekday: 'short', month: 'short', day: 'numeric' })} at ${formatTime(picked)}`);
          onDone();
        },
      },
    );

  return (
    <>
      <DialogHeader>
        <DialogTitle>Reschedule</DialogTitle>
        <DialogDescription>
          {appointment.service} with {appointment.provider}
        </DialogDescription>
      </DialogHeader>
      <div className="mt-5 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" disabled={offset === 0} onClick={() => setOffset((o) => o - 5)} aria-label="Earlier days">
          <ChevronLeft />
        </Button>
        <div className="grid flex-1 grid-cols-5 gap-1.5">
          {days.map((d) => {
            const key = toDateKey(d);
            const active = key === day;
            return (
              <button
                key={key}
                onClick={() => {
                  setDay(key);
                  setPicked(null);
                }}
                className={cn('relative rounded-md py-2 text-center text-xs transition-colors hover:bg-accent', active && 'text-primary-foreground hover:bg-transparent')}
              >
                {active && <motion.span layoutId="reschedule-day" transition={spring.snappy} className="absolute inset-0 rounded-md bg-primary" />}
                <span className="relative block">{d.toLocaleDateString([], { weekday: 'short' })}</span>
                <span className="relative block text-base font-semibold">{d.getDate()}</span>
              </button>
            );
          })}
        </div>
        <Button variant="ghost" size="icon-sm" disabled={offset >= 25} onClick={() => setOffset((o) => o + 5)} aria-label="Later days">
          <ChevronRight />
        </Button>
      </div>
      <div className="mt-4 min-h-[92px]">
        <AnimatePresence mode="wait">
          <motion.div key={day} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-4 gap-2">
            {slots.isPending
              ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)
              : slots.data?.map((s) => (
                  <Button
                    key={s.start}
                    size="sm"
                    variant={picked === s.start ? 'default' : 'outline'}
                    disabled={s.taken}
                    onClick={() => setPicked(s.start)}
                    className={cn(s.taken && 'line-through')}
                  >
                    {formatTime(s.start)}
                  </Button>
                ))}
          </motion.div>
        </AnimatePresence>
      </div>
      <DialogFooter className="mt-6">
        <Button variant="outline" onClick={onDone}>
          Keep current time
        </Button>
        <Button onClick={save} disabled={!picked || reschedule.isPending}>
          {reschedule.isPending && <Loader2 className="animate-spin" />}
          Confirm new time
        </Button>
      </DialogFooter>
    </>
  );
}
