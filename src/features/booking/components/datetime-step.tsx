import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarSearch, ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { toDateKey, toMonthKey } from '@/lib/format';
import { slide, spring } from '@/design-system/motion';
import { useAvailability } from '../hooks';
import { fmtDate, fmtTime, hourIn } from '../time';
import type { WizardState } from '../wizard';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

interface Props {
  slug: string;
  state: WizardState;
  onChange: (patch: Partial<WizardState>) => void;
}

export function DateTimeStep({ slug, state, onChange }: Props) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [month, setMonth] = useState(() => (state.date ? new Date(`${state.date}T00:00:00`) : new Date(today.getFullYear(), today.getMonth(), 1)));
  const [dir, setDir] = useState(1);
  const viewMonth = new Date(month.getFullYear(), month.getMonth(), 1);

  const zones = useMemo(() => [...new Set([state.tz, 'America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney', 'UTC'])], [state.tz]);
  const availability = useAvailability(
    slug,
    state.service && state.duration ? { serviceId: state.service.id, providerId: state.provider?.id ?? 'any', duration: state.duration, month: toMonthKey(viewMonth) } : null,
  );
  const days = availability.data?.days ?? {};

  const shiftMonth = (delta: number) => {
    setDir(delta);
    setMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1));
  };

  const offset = (viewMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const canGoBack = viewMonth > new Date(today.getFullYear(), today.getMonth(), 1);

  const slots = state.date ? (days[state.date] ?? []) : [];
  const groups = (['Morning', 'Afternoon', 'Evening'] as const)
    .map((label) => ({
      label,
      slots: slots.filter((s) => {
        const h = hourIn(s.start, state.tz);
        return label === 'Morning' ? h < 12 : label === 'Afternoon' ? h >= 12 && h < 17 : h >= 17;
      }),
    }))
    .filter((g) => g.slots.length);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Select a date & time</h2>
          <p className="text-sm text-muted-foreground">
            {state.service?.name} · {state.duration} min{state.provider && state.provider.id !== 'any' ? ` with ${state.provider.name}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NativeSelect aria-label="Time zone" value={state.tz} onChange={(e) => onChange({ tz: e.target.value })} className="h-8 w-auto max-w-[180px] text-xs">
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, ' ')}
              </option>
            ))}
          </NativeSelect>
          <Tabs
            size="sm"
            aria-label="Clock format"
            value={state.hour12 ? '12' : '24'}
            onValueChange={(v) => onChange({ hour12: v === '12' })}
            items={[
              { value: '12', label: '12h' },
              { value: '24', label: '24h' },
            ]}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,300px)_1fr]">
        <div className="rounded-lg border p-3">
          <div className="mb-3 flex items-center justify-between">
            <Button variant="outline" size="icon-sm" className="size-7" disabled={!canGoBack} onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <ChevronLeft />
            </Button>
            <p className="flex items-center gap-2 text-sm font-medium">
              {viewMonth.toLocaleDateString([], { month: 'long', year: 'numeric' })}
              {availability.isFetching && <LoaderCircle className="size-3.5 animate-spin text-muted-foreground" />}
            </p>
            <Button variant="outline" size="icon-sm" className="size-7" onClick={() => shiftMonth(1)} aria-label="Next month">
              <ChevronRight />
            </Button>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="overflow-hidden">
            <AnimatePresence mode="popLayout" custom={dir} initial={false}>
              <motion.div key={toMonthKey(viewMonth)} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" className="grid grid-cols-7 gap-1">
                {Array.from({ length: offset }, (_, i) => (
                  <span key={`pad${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1);
                  const key = toDateKey(d);
                  const available = !!days[key];
                  const selected = state.date === key;
                  const isToday = d.getTime() === today.getTime();
                  return (
                    <motion.button
                      key={key}
                      type="button"
                      disabled={!available}
                      whileTap={available ? { scale: 0.9 } : undefined}
                      onClick={() => onChange({ date: key, slot: null })}
                      aria-pressed={selected}
                      aria-label={d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + (available ? '' : ', unavailable')}
                      className={cn(
                        'relative grid h-9 w-full place-items-center rounded-md text-sm transition-colors',
                        available ? 'font-medium hover:bg-accent' : 'cursor-not-allowed text-muted-foreground opacity-50',
                        isToday && !selected && 'bg-accent',
                      )}
                    >
                      {selected && <motion.span layoutId="cal-selected" transition={spring.snappy} className="absolute inset-0 rounded-md bg-primary" />}
                      <span className={cn('relative', selected && 'text-primary-foreground')}>{i + 1}</span>
                      {available && <span className={cn('absolute bottom-1 size-1 rounded-full', selected ? 'bg-primary-foreground' : 'bg-foreground/45')} />}
                    </motion.button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium">{state.date ? fmtDate(`${state.date}T12:00:00`, state.tz) : 'Pick a date'}</p>
          <div className="mt-3 max-h-[340px] space-y-4 overflow-y-auto pr-1">
            <AnimatePresence mode="wait">
              {!state.date ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
                  <CalendarSearch className="mx-auto mb-2 size-6" />
                  Available times will appear here
                </motion.div>
              ) : (
                <motion.div key={state.date} initial="hidden" animate="show" exit={{ opacity: 0 }} variants={{ show: { transition: { staggerChildren: 0.02 } } }} className="space-y-4">
                  {groups.map((g) => (
                    <div key={g.label}>
                      <p className="mb-2 text-xs font-medium text-muted-foreground">{g.label}</p>
                      <div className="grid grid-cols-3 gap-2">
                        {g.slots.map((s) => {
                          const selected = state.slot === s.start;
                          return (
                            <motion.button
                              key={s.start}
                              type="button"
                              variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } }}
                              whileTap={{ scale: 0.95 }}
                              disabled={s.taken}
                              aria-pressed={selected}
                              onClick={() => onChange({ slot: s.start })}
                              className={cn(
                                'relative rounded-md border border-input bg-background text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:line-through disabled:opacity-40',
                                s.seatsLeft !== undefined ? 'h-11' : 'h-9',
                                selected && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
                              )}
                            >
                              {fmtTime(s.start, state)}
                              {s.seatsLeft !== undefined && <span className="-mt-0.5 block text-[10px] font-normal opacity-70">{s.seatsLeft} left</span>}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
