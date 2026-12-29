import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, CalendarCheck, CalendarX, Clock, Plus, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { StatusDonut } from '@/components/status-donut';
import { Timeline } from '@/components/timeline';
import { EmptyState } from '@/components/empty-state';
import { UserAvatar } from '@/components/user-avatar';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { customerName } from '@/features/bookings/api';
import { usePendingCount } from '@/features/bookings/hooks';
import { ServiceDot } from '@/features/bookings/components/booking-badges';
import { useSession } from '@/features/auth/hooks';
import { useUiStore } from '@/stores/ui-store';
import { formatDate, formatTime } from '@/lib/format';
import { fadeUp } from '@/design-system/motion';
import { useDashboardSummary } from '../hooks';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function DashboardPage() {
  const query = useDashboardSummary();
  const pending = usePendingCount();
  const session = useSession();
  const openBooking = useUiStore((s) => s.openBooking);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${session.data?.user.name.split(' ')[0] ?? ''}`}
        description={formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}
        actions={
          <Button onClick={() => setNewBookingOpen(true)}>
            <Plus />
            New booking
          </Button>
        }
      />
      <QueryState query={query}>
        {(d) => (
          <StaggerGroup className="space-y-6">
            <StaggerItem className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Today" icon={CalendarCheck} value={d.today.length} hint="Appointments" />
              <StatCard label="Waiting for approval" icon={Clock} value={pending} hint="Answer before they start" />
              <StatCard label="New customers" icon={UserPlus} value={d.newCustomers} hint="This month" />
              <StatCard label="No-show rate" icon={CalendarX} value={d.noShowRate === null ? '–' : d.noShowRate * 100} suffix="%" decimals={1} hint={d.noShowRate === null ? 'No finished visits this month' : 'This month'} />
            </StaggerItem>
            <StaggerItem className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              <Card>
                <CardHeaderRow title="Today" description={`${d.today.length} appointments`} />
                <CardContent>
                  {d.today.length === 0 ? (
                    <EmptyState icon={CalendarCheck}>Nothing on the books today.</EmptyState>
                  ) : (
                    <Timeline
                      items={d.today.map((b) => ({
                        id: b.id,
                        dotColor: b.service.color,
                        content: (
                          <button className="w-full text-left" onClick={() => openBooking(b.id)}>
                            <p className="text-xs text-muted-foreground">{formatTime(b.startAt)}</p>
                            <p className="text-sm font-medium hover:underline">{customerName(b)}</p>
                            <p className="text-xs text-muted-foreground">
                              {b.service.name} · {b.provider.name}
                            </p>
                          </button>
                        ),
                      }))}
                    />
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeaderRow
                  title="Upcoming"
                  action={
                    <Button variant="ghost" size="sm" asChild>
                      <Link to="/app/bookings">
                        All
                        <ArrowRight />
                      </Link>
                    </Button>
                  }
                />
                <CardContent className="space-y-1">
                  {d.upcoming.length === 0 && <EmptyState icon={CalendarCheck}>No upcoming bookings yet.</EmptyState>}
                  {d.upcoming.map((b, i) => (
                    <motion.button
                      key={b.id}
                      variants={fadeUp}
                      initial="hidden"
                      animate="show"
                      transition={{ delay: i * 0.04 }}
                      whileHover={{ x: 2 }}
                      onClick={() => openBooking(b.id)}
                      className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-accent"
                    >
                      <UserAvatar name={customerName(b)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{customerName(b)}</p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          <ServiceDot color={b.service.color} />
                          {b.service.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs">{formatDate(b.startAt, { weekday: 'short', day: 'numeric' })}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(b.startAt)}</p>
                      </div>
                      {b.status === 'pending' && <StatusBadge status="pending" className="hidden sm:inline-flex" />}
                    </motion.button>
                  ))}
                </CardContent>
              </Card>
              <Card className="lg:col-span-2 xl:col-span-1">
                <CardHeaderRow title="Bookings this month" />
                <CardContent>
                  <StatusDonut counts={d.statusCounts} />
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
    </>
  );
}
