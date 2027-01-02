import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarSearch, ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { ErrorState } from '@/components/query-state';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { slide, spring } from '@/design-system/motion';
import { pad2, timeZones } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useSlots, type SlotSource } from '../hooks';
import { dateKeyIn, fmtDate, fmtTime, hourIn, zoneLabel, type ClockPrefs } from '../time';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const PARTS = [
  ['Morning', 0, 12],
  ['Afternoon', 12, 17],
  ['Evening', 17, 24],
] as const;

export interface PickedTime extends ClockPrefs {
  /** YYYY-MM-DD in `tz` */
  date: string | null;
  startAt: string | null;
}

interface Props {
  source: SlotSource;
  value: PickedTime;
  onChange: (patch: Partial<PickedTime>) => void;
  /** Shown first in the list of zones, next to the visitor's own */
  businessZone: string;
  /** This visitor already holds this time, so the server no longer lists it as free */
  ownTime?: string;
}

interface Month {
  year: number;
  /** 1 to 12 */
  month: number;
}

const monthOf = (dateKey: string): Month => ({ year: Number(dateKey.slice(0, 4)), month: Number(dateKey.slice(5, 7)) });
const shift = (m: Month, by: number): Month => {
  const d = new Date(m.year, m.month - 1 + by, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};
const dayKey = (m: Month, day: number) => `${m.year}-${pad2(m.month)}-${pad2(day)}`;

/** A month calendar with the free times of the chosen day. Every date and time is in the visitor's chosen zone. */
export function SlotPicker({ source, value, onChange, businessZone, ownTime }: Props) {
  const { tz } = value;
  const [now] = useState(() => Date.now());
  const today = dateKeyIn(now, tz);
  const [month, setMonth] = useState(() => monthOf(value.date ?? today));
  const [dir, setDir] = useState(1);

  const first = new Date(month.year, month.month - 1, 1);
  const days = new Date(month.year, month.month, 0).getDate();
  const from = dayKey(month, 1) < today ? today : dayKey(month, 1);
  const query = useSlots(source, { from, to: dayKey(month, days), timeZone: tz });

  const byDay = useMemo(() => {
    const all = new Set(query.data?.map((s) => s.startAt));
    if (ownTime) all.add(ownTime);
    const map = new Map<string, string[]>();
    for (const startAt of [...all].sort()) {
      const key = dateKeyIn(startAt, tz);
      map.set(key, [...(map.get(key) ?? []), startAt]);
    }
    return map;
  }, [query.data, ownTime, tz]);

  const turn = (by: 1 | -1) => {
    setDir(by);
    setMonth(shift(month, by));
  };
  const canGoBack = dayKey(month, 1) > today;
  const monthName = first.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const monthIsEmpty = query.isSuccess && !query.isFetching && !Array.from({ length: days }, (_, i) => dayKey(month, i + 1)).some((d) => byDay.has(d));
  const times = value.date ? (byDay.get(value.date) ?? []) : [];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label="Time zone"
          value={tz}
          onChange={(e) => onChange({ tz: e.target.value, date: value.startAt ? dateKeyIn(value.startAt, e.target.value) : null })}
          className="h-8 w-auto max-w-[200px] text-xs"
        >
          {[...new Set([tz, businessZone, ...timeZones()])].map((z) => (
            <option key={z} value={z}>
              {zoneLabel(z)}
            </option>
          ))}
        </NativeSelect>
        <Tabs
          size="sm"
          aria-label="Clock format"
          value={value.hour12 ? '12' : '24'}
          onValueChange={(v) => onChange({ hour12: v === '12' })}
          items={[
            { value: '12', label: '12h' },
            { value: '24', label: '24h' },
          ]}
        />
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,300px)_1fr]">
        <div className="h-fit rounded-lg border p-3">
          <div className="mb-3 flex items-center justify-between">
            <Button variant="outline" size="icon-sm" className="size-8" disabled={!canGoBack} onClick={() => turn(-1)} aria-label="Previous month">
              <ChevronLeft />
            </Button>
            <p className="flex items-center gap-2 text-sm font-medium" aria-live="polite">
              {monthName}
              {query.isFetching && <LoaderCircle className="size-3.5 animate-spin text-muted-foreground" />}
            </p>
            <Button variant="outline" size="icon-sm" className="size-8" onClick={() => turn(1)} aria-label="Next month">
              <ChevronRight />
            </Button>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground" aria-hidden>
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="overflow-hidden">
            <AnimatePresence mode="popLayout" custom={dir} initial={false}>
              <motion.div key={dayKey(month, 1)} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" className="grid grid-cols-7 gap-1">
                {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => (
                  <span key={`pad${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const key = dayKey(month, i + 1);
                  const free = byDay.has(key);
                  const selected = value.date === key;
                  return (
                    <motion.button
                      key={key}
                      type="button"
                      disabled={!free}
                      whileTap={free ? { scale: 0.9 } : undefined}
                      onClick={() => onChange({ date: key, startAt: null })}
                      aria-pressed={selected}
                      aria-label={new Date(month.year, month.month - 1, i + 1).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + (free ? '' : ', unavailable')}
                      className={cn(
                        'relative grid h-10 w-full place-items-center rounded-md text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
                        free ? 'font-medium hover:bg-accent' : 'cursor-not-allowed text-muted-foreground opacity-50',
                        key === today && !selected && 'bg-accent',
                      )}
                    >
                      {selected && <motion.span layoutId="cal-selected" transition={spring.snappy} className="absolute inset-0 rounded-md bg-primary" />}
                      <span className={cn('relative', selected && 'text-primary-foreground')}>{i + 1}</span>
                      {free && <span className={cn('absolute bottom-1 size-1 rounded-full', selected ? 'bg-primary-foreground' : 'bg-foreground/45')} />}
                    </motion.button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => query.refetch()} className="h-fit" />
        ) : value.date ? (
          <div>
            <p className="text-sm font-medium">{new Date(`${value.date}T12:00:00`).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <motion.div key={value.date} initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="radiogroup" aria-label="Free times" className="mt-3 max-h-[340px] space-y-4 overflow-y-auto p-0.5">
              {times.length === 0 && !query.isFetching && <p className="text-sm text-muted-foreground">No free times are left on this day. Please choose another.</p>}
              {PARTS.map(([label, start, end]) => {
                const list = times.filter((t) => hourIn(t, tz) >= start && hourIn(t, tz) < end);
                return list.length ? (
                  <div key={label}>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {list.map((t) => (
                        <motion.button
                          key={t}
                          type="button"
                          role="radio"
                          aria-checked={value.startAt === t}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onChange({ startAt: t })}
                          className={cn(
                            'h-10 rounded-md border border-input bg-background text-sm font-medium tabular-nums outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50',
                            value.startAt === t && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
                          )}
                        >
                          {fmtTime(t, value)}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ) : null;
              })}
            </motion.div>
          </div>
        ) : (
          <div className="h-fit rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            <CalendarSearch className="mx-auto mb-2 size-6" />
            {monthIsEmpty ? (
              <>
                <p>No free times in {monthName}.</p>
                <Button variant="link" className="h-auto p-0" onClick={() => turn(1)}>
                  Look at the next month
                </Button>
              </>
            ) : (
              'Choose a day to see its free times'
            )}
          </div>
        )}
      </div>
      {tz !== businessZone && (
        <p className="mt-4 text-xs text-muted-foreground">
          Times are in {zoneLabel(tz)}. The business is in {zoneLabel(businessZone)}
          {value.startAt && `, where this is ${fmtDate(value.startAt, businessZone, { weekday: 'short', day: 'numeric', month: 'short' })} at ${fmtTime(value.startAt, { ...value, tz: businessZone })}`}.
        </p>
      )}
    </div>
  );
}
