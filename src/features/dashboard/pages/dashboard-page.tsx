import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, CalendarCheck, CalendarX, DollarSign, Plus, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Progress } from '@/components/ui/misc';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { StatusDonut } from '@/components/status-donut';
import { Timeline } from '@/components/timeline';
import { EmptyState } from '@/components/empty-state';
import { UserAvatar } from '@/components/user-avatar';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { ServiceDot } from '@/features/bookings/components/booking-badges';
import { useSession } from '@/features/auth/hooks';
import { useUiStore } from '@/stores/ui-store';
import { formatDate, formatTime } from '@/lib/format';
import { fadeUp } from '@/design-system/motion';
import { useDashboardSummary } from '../hooks';
import { RevenueChart } from '../components/revenue-chart';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function DashboardPage() {
  const query = useDashboardSummary();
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
              <StatCard label="Total bookings" icon={CalendarCheck} value={d.totalBookings} hint={`${d.pending} waiting for approval`} />
              <StatCard label="Revenue" icon={DollarSign} value={d.revenue} prefix="$" hint="Paid bookings this period" />
              <StatCard label="New customers" icon={UserPlus} value={d.newCustomers} hint="This month" />
              <StatCard label="No-show rate" icon={CalendarX} value={d.noShowRate} suffix="%" decimals={1} hint="Down 0.8 pts from last month" />
            </StaggerItem>
            <StaggerItem className="grid gap-6 xl:grid-cols-[1fr_340px]">
              <RevenueChart />
              <Card>
                <CardHeaderRow title="Bookings by status" />
                <CardContent>
                  <StatusDonut counts={d.statusCounts} />
                </CardContent>
              </Card>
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
                            <p className="text-xs text-muted-foreground">{formatTime(b.start)}</p>
                            <p className="text-sm font-medium hover:underline">{b.customer.name}</p>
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
                      <UserAvatar name={b.customer.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{b.customer.name}</p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          <ServiceDot color={b.service.color} />
                          {b.service.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs">{formatDate(b.start, { weekday: 'short', day: 'numeric' })}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(b.start)}</p>
                      </div>
                      <StatusBadge status={b.status} className="hidden sm:inline-flex" />
                    </motion.button>
                  ))}
                </CardContent>
              </Card>
              <Card className="lg:col-span-2 xl:col-span-1">
                <CardHeaderRow title="Team utilisation" description="Booked hours vs available, this week" />
                <CardContent className="space-y-4">
                  {d.team.map((t) => (
                    <div key={t.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <UserAvatar name={t.name} className="size-6 text-[10px]" />
                          {t.name}
                        </span>
                        <span className="tabular-nums text-muted-foreground">{t.utilization}%</span>
                      </div>
                      <Progress value={t.utilization} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
    </>
  );
}
