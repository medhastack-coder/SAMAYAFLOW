import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Hourglass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ease, fadeUp, spring, stagger } from '@/design-system/motion';
import type { WizardState } from '../wizard';
import { AddToCalendar, BookingFacts } from './booking-facts';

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
  const { booking, details } = state;
  if (!booking) return null;
  const pending = booking.status === 'pending';
  return (
    <motion.div variants={stagger(0.08, 0.2)} initial="hidden" animate="show" className="py-6 text-center">
      {pending ? (
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-warning/10 text-warning">
          <Hourglass className="size-7" />
        </span>
      ) : (
        <SuccessMark />
      )}
      <motion.h2 variants={fadeUp} className="mt-5 text-2xl font-bold tracking-tight">
        {pending ? 'Request sent' : "You're booked!"}
      </motion.h2>
      <motion.p variants={fadeUp} className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {pending && `${booking.businessName} still has to approve it. The time is kept for you meanwhile. `}
        We're emailing the details and your private link to <b className="break-all text-foreground">{details?.email}</b>. Check your spam folder too.
      </motion.p>
      <motion.div variants={fadeUp} className="mx-auto mt-6 max-w-md">
        <BookingFacts booking={booking} clock={state} />
      </motion.div>
      <motion.div variants={fadeUp} className="mt-6 flex flex-wrap justify-center gap-2">
        {!pending && <AddToCalendar booking={booking} />}
        <Button asChild>
          <Link to={{ pathname: '/manage', hash: booking.manageToken }}>View, change or cancel</Link>
        </Button>
      </motion.div>
      <motion.p variants={fadeUp} className="mt-6 text-xs text-muted-foreground">
        Booking reference <span className="font-mono text-foreground">{booking.reference}</span>
      </motion.p>
    </motion.div>
  );
}
