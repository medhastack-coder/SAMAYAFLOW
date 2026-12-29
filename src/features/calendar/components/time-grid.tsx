import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { addDays, formatTime, sameDay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { customerName, type Booking } from '@/features/bookings/api';
import { placeBookings } from '../lanes';

const DAY_STARTS = 7;
const DAY_ENDS = 21;
const HOUR_PX = 56;

const minutesOf = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};

/** The usual day, stretched when a booking is earlier or later. A booking past midnight ends at the bottom of its day. */
function hoursFor(bookings: Booking[]) {
  const first = Math.min(DAY_STARTS, ...bookings.map((b) => Math.floor(minutesOf(b.startAt) / 60)));
  const last = Math.max(DAY_ENDS, ...bookings.map((b) => Math.min(24, Math.ceil((minutesOf(b.startAt) + b.durationMinutes) / 60))));
  return Array.from({ length: last - first }, (_, i) => first + i);
}

interface Props {
  start: Date;
  days: number;
  bookings: Booking[];
  onOpen: (id: string) => void;
}

/** Day or week grid with hour rows and bookings laid out in lanes. */
export function TimeGrid({ start, days, bookings, onOpen }: Props) {
  const columns = Array.from({ length: days }, (_, i) => addDays(start, i));
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const hours = hoursFor(bookings);
  const nowTop = ((now.getHours() * 60 + now.getMinutes() - hours[0] * 60) / 60) * HOUR_PX;

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: days > 1 ? 760 : undefined }}>
        <div className="grid border-b" style={{ gridTemplateColumns: `56px repeat(${days}, 1fr)` }}>
          <div />
          {columns.map((d) => {
            const today = sameDay(d, now);
            return (
              <div key={d.toISOString()} className="border-l px-2 py-2 text-center">
                <p className="text-xs text-muted-foreground">{d.toLocaleDateString([], { weekday: 'short' })}</p>
                <p className={cn('mx-auto mt-0.5 grid size-7 place-items-center rounded-full text-sm font-semibold', today && 'bg-primary text-primary-foreground')}>{d.getDate()}</p>
              </div>
            );
          })}
        </div>
        <div className="relative grid max-h-[640px] overflow-y-auto" style={{ gridTemplateColumns: `56px repeat(${days}, 1fr)` }}>
          <div>
            {hours.map((h) => (
              <div key={h} className="relative pr-2 text-right text-[11px] text-muted-foreground" style={{ height: HOUR_PX }}>
                <span className="relative -top-2">{h === hours[0] ? '' : formatTime(new Date(2000, 0, 1, h))}</span>
              </div>
            ))}
          </div>
          {columns.map((d) => {
            const placed = placeBookings(bookings.filter((b) => sameDay(b.startAt, d)));
            return (
              <div key={d.toISOString()} className="relative border-l">
                {hours.map((h) => (
                  <div key={h} className="border-b border-dashed border-border/60" style={{ height: HOUR_PX }} />
                ))}
                {sameDay(d, now) && nowTop > 0 && nowTop < hours.length * HOUR_PX && (
                  <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: nowTop }}>
                    <span className="-ml-1 size-2 rounded-full bg-destructive" />
                    <span className="h-px flex-1 bg-destructive" />
                  </div>
                )}
                {placed.map(({ booking: b, lane, lanes }, i) => {
                  const top = ((minutesOf(b.startAt) - hours[0] * 60) / 60) * HOUR_PX;
                  const height = Math.max(22, (Math.min(b.durationMinutes, 24 * 60 - minutesOf(b.startAt)) / 60) * HOUR_PX - 2);
                  const muted = ['cancelled', 'rejected', 'noshow', 'expired'].includes(b.status);
                  return (
                    <motion.button
                      key={b.id}
                      layout
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: muted ? 0.5 : 1, scale: 1 }}
                      transition={{ delay: Math.min(i * 0.02, 0.3), duration: 0.25 }}
                      whileHover={{ scale: 1.02, zIndex: 10 }}
                      onClick={() => onOpen(b.id)}
                      className={cn('absolute z-[1] overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm', muted && 'line-through')}
                      style={{
                        top,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                        borderLeftColor: b.service.color,
                        background: `color-mix(in oklab, ${b.service.color} 14%, var(--card))`,
                      }}
                    >
                      <p className="truncate font-medium">{customerName(b)}</p>
                      {height > 34 && <p className="truncate text-muted-foreground">{b.service.name}</p>}
                      {height > 50 && <p className="truncate text-muted-foreground">{formatTime(b.startAt)}</p>}
                    </motion.button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
