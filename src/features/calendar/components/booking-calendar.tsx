import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/misc';
import { ErrorState } from '@/components/query-state';
import { UserAvatar } from '@/components/user-avatar';
import { useBookings } from '@/features/bookings/hooks';
import { useProviders } from '@/features/team/hooks';
import { useUiStore } from '@/stores/ui-store';
import { addDays, startOfDay, startOfWeek, toDateKey } from '@/lib/format';
import { cn } from '@/lib/utils';
import { TimeGrid } from './time-grid';
import { MonthGrid } from './month-grid';

type View = 'day' | 'week' | 'month';

function rangeFor(view: View, anchor: Date) {
  if (view === 'day') return { start: startOfDay(anchor), end: addDays(startOfDay(anchor), 1) };
  if (view === 'week') return { start: startOfWeek(anchor), end: addDays(startOfWeek(anchor), 7) };
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  return { start: startOfWeek(first), end: addDays(startOfWeek(first), 42) };
}

function titleFor(view: View, start: Date, anchor: Date) {
  if (view === 'day') return anchor.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  if (view === 'month') return anchor.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const end = addDays(start, 6);
  return `${start.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString([], { month: start.getMonth() === end.getMonth() ? undefined : 'short', day: 'numeric', year: 'numeric' })}`;
}

/**
 * Bookings calendar with day, week and month views. View, date and provider
 * filter live in the URL so a calendar view can be shared.
 * `showProviders` is off in the staff portal, where the server only returns the provider's own bookings.
 */
export function BookingCalendar({ showProviders = true }: { showProviders?: boolean }) {
  const [params, setParams] = useSearchParams();
  const view = (params.get('view') as View | null) ?? 'week';
  const anchor = useMemo(() => {
    const d = params.get('date');
    return d ? new Date(`${d}T00:00:00`) : startOfDay(new Date());
  }, [params]);
  const providerIds = params.get('providers')?.split(',').filter(Boolean) ?? [];
  const team = useProviders(showProviders);
  const openBooking = useUiStore((s) => s.openBooking);

  const { start, end } = rangeFor(view, anchor);
  const query = useBookings({ tab: 'all', from: start.toISOString(), to: end.toISOString(), providerIds: providerIds.join(',') || undefined, perPage: 500 });

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true });
  };
  const step = (dir: 1 | -1) => {
    const d = view === 'day' ? addDays(anchor, dir) : view === 'week' ? addDays(anchor, 7 * dir) : new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
    set({ date: toDateKey(d) });
  };
  const toggleProvider = (id: string) => {
    const next = providerIds.includes(id) ? providerIds.filter((p) => p !== id) : [...providerIds, id];
    set({ providers: next.join(',') || null });
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b p-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" onClick={() => set({ date: null })}>
            Today
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => step(1)} aria-label="Next">
            <ChevronRight />
          </Button>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2 key={titleFor(view, start, anchor)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="text-sm font-semibold">
            {titleFor(view, start, anchor)}
          </motion.h2>
        </AnimatePresence>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {showProviders && team.data && (
            <div className="flex items-center gap-1" role="group" aria-label="Filter by provider">
              {team.data.map((t) => {
                const on = providerIds.length === 0 || providerIds.includes(t.id);
                return (
                  <motion.button key={t.id} whileTap={{ scale: 0.9 }} onClick={() => toggleProvider(t.id)} aria-pressed={providerIds.includes(t.id)} title={t.name} className={cn('rounded-full ring-2 ring-transparent transition-opacity', providerIds.includes(t.id) && 'ring-primary', !on && 'opacity-40')}>
                    <UserAvatar name={t.name} className="size-7 text-[10px]" />
                  </motion.button>
                );
              })}
            </div>
          )}
          <Tabs
            size="sm"
            aria-label="Calendar view"
            value={view}
            onValueChange={(v) => set({ view: v })}
            collapseLabels
            items={[
              { value: 'day', label: 'Day', icon: CalendarDays, ariaLabel: 'Day' },
              { value: 'week', label: 'Week', icon: Columns3, ariaLabel: 'Week' },
              { value: 'month', label: 'Month', icon: CalendarRange, ariaLabel: 'Month' },
            ]}
          />
        </div>
      </div>
      {query.isPending ? (
        <Skeleton className="m-4 h-[520px]" />
      ) : query.isError ? (
        <ErrorState className="m-4" message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${view}-${start.toISOString()}`} initial={{ opacity: 0 }} animate={{ opacity: query.isPlaceholderData ? 0.6 : 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {view === 'month' ? (
              <MonthGrid month={anchor} bookings={query.data.data} onOpen={openBooking} onDay={(d) => set({ view: 'day', date: toDateKey(d) })} />
            ) : (
              <TimeGrid start={start} days={view === 'day' ? 1 : 7} bookings={query.data.data} onOpen={openBooking} />
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </Card>
  );
}
