import { useMemo } from 'react';
import { motion } from 'motion/react';
import { CalendarCheck, CheckCircle2, Clock, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { useSession } from '@/features/auth/hooks';
import { customerName } from '@/features/bookings/api';
import { useBookings, useSetBookingStatus } from '@/features/bookings/hooks';
import { ServiceDot } from '@/features/bookings/components/booking-badges';
import { useUiStore } from '@/stores/ui-store';
import { addDays, formatDate, formatTime, startOfDay } from '@/lib/format';
import { cn } from '@/lib/utils';

/** The provider's day at a glance. The API only returns their own bookings. */
export default function TodayPage() {
  const session = useSession();
  const range = useMemo(() => {
    const s = startOfDay(new Date());
    return { from: s.toISOString(), to: addDays(s, 1).toISOString() };
  }, []);
  const query = useBookings({ tab: 'all', ...range, perPage: 200 });
  const setStatus = useSetBookingStatus();
  const openBooking = useUiStore((s) => s.openBooking);
  const now = new Date();

  return (
    <>
      <PageHeader title={`Hi ${session.data?.user.name.split(' ')[0] ?? ''}`} description={formatDate(now, { weekday: 'long', month: 'long', day: 'numeric' })} />
      <QueryState query={query}>
        {({ data }) => {
          const list = data.filter((b) => !['cancelled', 'rejected', 'expired'].includes(b.status));
          const next = list.find((b) => new Date(b.endAt) > now && (b.status === 'confirmed' || b.status === 'pending'));
          const minutes = list.reduce((s, b) => s + b.durationMinutes, 0);
          return (
            <StaggerGroup className="space-y-6">
              <StaggerItem className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Appointments today" icon={CalendarCheck} value={list.length} />
                <StatCard label="Booked hours" icon={Clock} value={Math.round(minutes / 6) / 10} decimals={1} suffix=" h" />
                <StatCard label="Completed" icon={CheckCircle2} value={list.filter((b) => b.status === 'completed').length} />
              </StaggerItem>
              {next && (
                <StaggerItem>
                  <motion.button whileHover={{ y: -2 }} onClick={() => openBooking(next.id)} className="w-full rounded-xl bg-primary p-5 text-left text-primary-foreground">
                    <p className="text-sm opacity-70">Up next · {formatTime(next.startAt)}</p>
                    <p className="mt-1 text-lg font-semibold">{customerName(next)}</p>
                    <p className="text-sm opacity-80">
                      {[next.service.name, next.location?.name].filter(Boolean).join(' · ')}
                    </p>
                  </motion.button>
                </StaggerItem>
              )}
              <StaggerItem>
                <Card>
                  <CardHeaderRow title="Schedule" />
                  <CardContent>
                    {list.length === 0 ? (
                      <EmptyState icon={CalendarCheck}>No appointments today.</EmptyState>
                    ) : (
                      <div className="space-y-2">
                        {list.map((b) => {
                          const past = new Date(b.endAt) < now;
                          const canClose = b.status === 'confirmed' && b.allowedActions.includes('complete');
                          return (
                            <div key={b.id} className={cn('flex flex-wrap items-center gap-3 rounded-lg border p-3', past && 'bg-muted/40')}>
                              <span className="w-20 text-sm tabular-nums text-muted-foreground">{formatTime(b.startAt)}</span>
                              <button onClick={() => openBooking(b.id)} className="min-w-0 flex-1 text-left">
                                <p className="truncate font-medium hover:underline">{customerName(b)}</p>
                                <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                  <ServiceDot color={b.service.color} />
                                  {b.service.name}
                                </p>
                              </button>
                              <StatusBadge status={b.status} />
                              {canClose && (
                                <div className="flex gap-1">
                                  <Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: 'completed' })}>
                                    <CheckCircle2 />
                                    Done
                                  </Button>
                                  <Button size="sm" variant="ghost-destructive" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: 'noshow' })}>
                                    <UserX />
                                    No-show
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </StaggerItem>
            </StaggerGroup>
          );
        }}
      </QueryState>
    </>
  );
}
