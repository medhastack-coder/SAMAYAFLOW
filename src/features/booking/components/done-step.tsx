import { Link } from 'react-router';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Calendar, CalendarPlus, Clock, CreditCard, Download, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppIcon } from '@/components/icons';
import { money } from '@/lib/format';
import { ease, fadeUp, spring, stagger } from '@/design-system/motion';
import { downloadIcs, fmtDate, fmtTime, googleCalendarUrl } from '../time';
import { dueNow, endOf, isFree, type WizardState } from '../wizard';

/** Animated check with a burst of dots: replaces a confetti library with ~30 lines of motion. */
function SuccessMark() {
  const dots = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <div className="relative mx-auto size-16">
      {dots.map((a, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 size-1.5 rounded-full bg-success"
          initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 1 }}
          animate={{ x: `calc(-50% + ${Math.cos(a) * 52}px)`, y: `calc(-50% + ${Math.sin(a) * 52}px)`, scale: [0, 1.4, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 0.9, delay: 0.35, ease: ease.out }}
        />
      ))}
      <motion.span className="absolute inset-0 grid place-items-center rounded-full bg-success/10 text-success" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring.bouncy}>
        <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.2, ease: ease.out }} />
        </svg>
      </motion.span>
    </div>
  );
}

export function DoneStep({ state }: { state: WizardState }) {
  const { service, slot, confirmation, details } = state;
  if (!service || !slot || !confirmation) return null;
  const start = new Date(slot);
  const end = endOf(state)!;
  const location = service.mode === 'online' ? 'Google Meet' : 'Aura Wellness Studio, 221 Harbor St';
  const rows = [
    { icon: <AppIcon name={service.icon} className="size-4 text-muted-foreground" />, text: <span className="font-medium">{service.name}</span> },
    { icon: <User className="size-4 text-muted-foreground" />, text: confirmation.autoAssigned ? `${confirmation.providerName} (assigned automatically)` : confirmation.providerName },
    { icon: <Calendar className="size-4 text-muted-foreground" />, text: fmtDate(slot, state.tz) },
    { icon: <Clock className="size-4 text-muted-foreground" />, text: `${fmtTime(start, state)} – ${fmtTime(end, state)}` },
    { icon: <CreditCard className="size-4 text-muted-foreground" />, text: isFree(state) ? 'No payment needed' : `${money(dueNow(state))} paid with ${state.gateway}` },
  ];

  return (
    <motion.div variants={stagger(0.08, 0.3)} initial="hidden" animate="show" className="py-8 text-center">
      <SuccessMark />
      <motion.h2 variants={fadeUp} className="mt-5 text-2xl font-bold tracking-tight">
        You're booked!
      </motion.h2>
      <motion.p variants={fadeUp} className="mt-2 text-sm text-muted-foreground">
        A confirmation has been sent to <b className="text-foreground">{details?.email}</b>
      </motion.p>
      <motion.div variants={fadeUp} className="mx-auto mt-6 max-w-md divide-y rounded-lg border text-left text-sm">
        {rows.map((r, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.06 }} className="flex items-center gap-3 px-4 py-3">
            {r.icon}
            {r.text}
          </motion.div>
        ))}
      </motion.div>
      <motion.div variants={fadeUp} className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="outline" asChild>
          <a href={googleCalendarUrl(service.name, start, end, location)} target="_blank" rel="noreferrer">
            <CalendarPlus />
            Google Calendar
          </a>
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            downloadIcs(service.name, start, end, location);
            toast.info('Downloaded .ics file');
          }}
        >
          <Download />
          Outlook / Apple
        </Button>
        <Button asChild>
          <Link to="/portal">Manage booking</Link>
        </Button>
      </motion.div>
      <motion.p variants={fadeUp} className="mt-6 text-xs text-muted-foreground">
        Booking reference <span className="font-mono text-foreground">{confirmation.reference}</span> · Free cancellation up to 24 hours before
      </motion.p>
    </motion.div>
  );
}
