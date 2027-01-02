import { Link, useLocation } from 'react-router';
import { motion } from 'motion/react';
import { CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo, ThemeToggle } from '@/components/brand';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { ease, stagger } from '@/design-system/motion';

const TODAY = [
  ['Hair colour & cut', '09:00 – 10:30 · Emma W.', 'Paid', 'bg-white'],
  ['Strategy call', '11:00 – 11:45 · Zoom', 'Pending', 'bg-zinc-500'],
  ['Yoga · group (8/12)', '17:30 – 18:30 · Studio A', 'Group', 'bg-zinc-600'],
];

function BrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-900 p-10 text-white lg:flex">
      {/* Slowly drifting glow behind the preview card */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-1/3 size-[28rem] rounded-full bg-white/5 blur-3xl"
        animate={{ x: [0, 60, 0], y: [0, -40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <Link to="/" className="relative flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-7 items-center justify-center rounded-md bg-white text-zinc-900">
          <CalendarClock className="size-4" />
        </span>
        Slotra
      </Link>
      <motion.div
        className="relative mx-auto w-full max-w-md rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur"
        initial={{ opacity: 0, y: 20, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.7, ease: ease.out, delay: 0.1 }}
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Today</p>
          <p className="text-xs text-zinc-400">6 appointments</p>
        </div>
        <motion.div className="mt-4 space-y-3 text-sm" variants={stagger(0.12, 0.4)} initial="hidden" animate="show">
          {TODAY.map(([title, meta, tag, bar]) => (
            <motion.div key={title} className="flex items-center gap-3" variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}>
              <span className={`h-9 w-1 rounded ${bar}`} />
              <div className="flex-1">
                <p>{title}</p>
                <p className="text-xs text-zinc-400">{meta}</p>
              </div>
              <span className="rounded-md border border-white/15 px-2 py-0.5 text-xs">{tag}</span>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
      <blockquote className="relative space-y-2">
        <p className="text-lg">“Slotra replaced three tools and a paper diary. Our team saves hours every week, and customers love booking online.”</p>
        <footer className="text-sm text-zinc-400">Sofia Lindqvist, Flow Yoga Collective</footer>
      </blockquote>
    </aside>
  );
}

export default function AuthLayout() {
  const { pathname } = useLocation();
  const onRegister = pathname.startsWith('/register');
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <BrandPanel />
      <main className="relative flex min-w-0 items-center justify-center p-6 sm:p-10">
        <div className="absolute right-4 top-4 flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" asChild>
            <Link to={onRegister ? '/login' : '/register'}>{onRegister ? 'Log in' : 'Sign up'}</Link>
          </Button>
        </div>
        <div className="w-full max-w-[380px]">
          <Logo className="mb-8 justify-center lg:hidden" />
          <AnimatedOutlet />
          <p className="mt-8 text-center text-xs text-muted-foreground">
            By continuing, you agree to our{' '}
            <a href="#" className="underline underline-offset-4">
              Terms
            </a>{' '}
            and{' '}
            <a href="#" className="underline underline-offset-4">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
