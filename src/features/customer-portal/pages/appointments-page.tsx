import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { EmptyState } from '@/components/empty-state';
import { stagger } from '@/design-system/motion';
import { usePortalAppointments } from '../hooks';
import type { PortalAppointment } from '../api';
import { AppointmentCard } from '../components/appointment-card';
import { RescheduleDialog } from '../components/reschedule-dialog';

type Tab = 'upcoming' | 'past' | 'cancelled';

const isUpcoming = (a: PortalAppointment) => new Date(a.start) > new Date() && a.status !== 'cancelled';

export default function PortalAppointmentsPage() {
  const query = usePortalAppointments();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab | null) ?? 'upcoming';
  const [rescheduling, setRescheduling] = useState<PortalAppointment | null>(null);

  return (
    <>
      <PageHeader title="Appointments" description="Reschedule or cancel up to 24 hours before your visit." />
      <QueryState query={query}>
        {(all) => {
          const groups: Record<Tab, PortalAppointment[]> = {
            upcoming: all.filter(isUpcoming).sort((a, b) => a.start.localeCompare(b.start)),
            past: all.filter((a) => !isUpcoming(a) && a.status !== 'cancelled').sort((a, b) => b.start.localeCompare(a.start)),
            cancelled: all.filter((a) => a.status === 'cancelled'),
          };
          const list = groups[tab];
          return (
            <>
              <Tabs
                aria-label="Appointment filter"
                value={tab}
                onValueChange={(t) => setParams({ tab: t }, { replace: true })}
                items={(['upcoming', 'past', 'cancelled'] as const).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1), count: groups[v].length }))}
                className="mb-4"
              />
              <AnimatePresence mode="wait">
                <motion.div key={tab} variants={stagger(0.05)} initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: 0.12 } }} className="space-y-3">
                  {list.length === 0 ? (
                    <EmptyState icon={CalendarDays}>No {tab} appointments.</EmptyState>
                  ) : (
                    list.map((a) => <AppointmentCard key={a.id} appointment={a} onReschedule={setRescheduling} />)
                  )}
                </motion.div>
              </AnimatePresence>
            </>
          );
        }}
      </QueryState>
      <RescheduleDialog appointment={rescheduling} onClose={() => setRescheduling(null)} />
    </>
  );
}
