import { motion } from 'motion/react';
import { addDays, formatTime, sameDay, startOfWeek } from '@/lib/format';
import { cn } from '@/lib/utils';
import { customerName, type Booking } from '@/features/bookings/api';

interface Props {
  month: Date;
  bookings: Booking[];
  onOpen: (id: string) => void;
  onDay: (d: Date) => void;
}

/** Month overview: up to three bookings per day and a "+n more" link to the day view. */
export function MonthGrid({ month, bookings, onOpen, onDay }: Props) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = startOfWeek(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const today = new Date();

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px]">
        <div className="grid grid-cols-7 border-b text-center text-xs text-muted-foreground">
          {cells.slice(0, 7).map((d) => (
            <div key={d.toISOString()} className="py-2">
              {d.toLocaleDateString([], { weekday: 'short' })}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const mine = bookings.filter((b) => sameDay(b.startAt, d)).sort((a, b) => a.startAt.localeCompare(b.startAt));
            const inMonth = d.getMonth() === month.getMonth();
            return (
              <motion.div
                key={d.toISOString()}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.006 }}
                className={cn('min-h-28 border-b border-r p-1.5 [&:nth-child(7n+1)]:border-l', !inMonth && 'bg-muted/40')}
              >
                <button
                  onClick={() => onDay(d)}
                  className={cn(
                    'mb-1 grid size-6 place-items-center rounded-full text-xs hover:bg-accent',
                    !inMonth && 'text-muted-foreground',
                    sameDay(d, today) && 'bg-primary font-semibold text-primary-foreground hover:bg-primary',
                  )}
                >
                  {d.getDate()}
                </button>
                <div className="space-y-0.5">
                  {mine.slice(0, 3).map((b) => (
                    <button key={b.id} onClick={() => onOpen(b.id)} className="flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] hover:bg-accent">
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: b.service.color }} />
                      <span className="text-muted-foreground">{formatTime(b.startAt)}</span>
                      <span className="truncate">{customerName(b)}</span>
                    </button>
                  ))}
                  {mine.length > 3 && (
                    <button onClick={() => onDay(d)} className="px-1 text-[11px] font-medium text-muted-foreground hover:text-foreground">
                      +{mine.length - 3} more
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
