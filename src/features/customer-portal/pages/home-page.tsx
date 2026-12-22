import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CalendarDays, Gift, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Progress } from '@/components/ui/misc';
import { PageSkeleton } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { EmptyState } from '@/components/empty-state';
import { StaggerGroup } from '@/components/motion/reveal';
import { formatDate, formatTime, pad2 } from '@/lib/format';
import { usePortalAppointments, usePortalProfile, usePortalSummary } from '../hooks';
import type { PortalAppointment } from '../api';
import { AppointmentCard } from '../components/appointment-card';
import { RescheduleDialog } from '../components/reschedule-dialog';

/** One digit that rolls when it changes */
function Digit({ value }: { value: string }) {
  return (
    <span className="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden align-bottom">
      <AnimatePresence initial={false}>
        <motion.span key={value} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 text-center">
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, new Date(to).getTime() - now);
  const parts = [
    ['days', Math.floor(ms / 864e5)],
    ['hrs', Math.floor(ms / 36e5) % 24],
    ['min', Math.floor(ms / 6e4) % 60],
    ['sec', Math.floor(ms / 1e3) % 60],
  ] as const;
  return (
    <div className="flex gap-3" aria-label="Time until your appointment">
      {parts.map(([label, n]) => (
        <div key={label} className="min-w-16 rounded-lg bg-primary-foreground/10 px-3 py-2 text-center">
          <p className="font-mono text-2xl font-bold tabular-nums" aria-hidden>
            {pad2(n)
              .split('')
              .map((d, i) => (
                <Digit key={i} value={d} />
              ))}
          </p>
          <p className="text-[11px] uppercase tracking-wide opacity-70">{label}</p>
        </div>
      ))}
    </div>
  );
}

function NextUp({ appt }: { appt: PortalAppointment }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-xl bg-primary p-6 text-primary-foreground">
      <motion.div className="absolute -right-16 -top-16 size-56 rounded-full bg-primary-foreground/5" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
      <p className="text-sm opacity-70">Your next appointment</p>
      <h2 className="mt-1 text-xl font-semibold">{appt.service}</h2>
      <p className="mt-1 text-sm opacity-80">
        {formatDate(appt.start, { weekday: 'long', month: 'long', day: 'numeric' })} at {formatTime(appt.start)} with {appt.provider}
      </p>
      <div className="relative mt-5">
        <Countdown to={appt.start} />
      </div>
    </motion.div>
  );
}

export default function PortalHomePage() {
  const profile = usePortalProfile();
  const appts = usePortalAppointments();
  const summary = usePortalSummary();
  const [rescheduling, setRescheduling] = useState<PortalAppointment | null>(null);

  if (appts.isPending || summary.isPending) return <PageSkeleton />;
  const upcoming = (appts.data ?? [])
    .filter((a) => new Date(a.start) > new Date() && (a.status === 'confirmed' || a.status === 'pending'))
    .sort((a, b) => a.start.localeCompare(b.start));
  const s = summary.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hi {profile.data?.name.split(' ')[0] ?? 'there'}</h1>
        <p className="text-sm text-muted-foreground">Here's what's coming up.</p>
      </div>
      {upcoming[0] && <NextUp appt={upcoming[0]} />}
      {s && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Visits this year" icon={CalendarDays} value={s.visitsThisYear} />
          <StatCard label="Package sessions left" icon={Package} value={s.pack.left} suffix={` / ${s.pack.total}`} hint={s.pack.name} />
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Loyalty reward</p>
                <Gift className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {s.visitsToReward} more visits to a free add-on
              </p>
              <Progress value={((10 - s.visitsToReward) / 10) * 100} className="mt-3" />
            </CardContent>
          </Card>
        </div>
      )}
      <Card>
        <CardHeaderRow
          title="Upcoming"
          description={`${upcoming.length} booked`}
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link to="/portal/appointments">
                View all
                <ArrowRight />
              </Link>
            </Button>
          }
        />
        <CardContent>
          {upcoming.length === 0 ? (
            <EmptyState icon={CalendarDays}>
              Nothing booked yet.
              <Button size="sm" asChild className="mt-2">
                <Link to="/book/aura-wellness">Book a session</Link>
              </Button>
            </EmptyState>
          ) : (
            <StaggerGroup className="space-y-3">
              {upcoming.slice(0, 3).map((a) => (
                <AppointmentCard key={a.id} appointment={a} onReschedule={setRescheduling} />
              ))}
            </StaggerGroup>
          )}
        </CardContent>
      </Card>
      <RescheduleDialog appointment={rescheduling} onClose={() => setRescheduling(null)} />
    </div>
  );
}
