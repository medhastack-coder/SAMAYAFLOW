import { Link } from 'react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, BarChart3, CalendarCheck, CalendarDays, Layers, LayoutDashboard, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrowserFrame } from '@/components/browser-frame';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/user-avatar';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { ease, fadeUp, stagger } from '@/design-system/motion';

const BARS = [40, 62, 48, 75, 58, 88, 70, 95, 82, 100, 78, 92];
const STATS = [
  ['Bookings', 1284, '', '', '+12.4%'],
  ['Revenue', 48920, '$', '', '+8.1%'],
  ['New customers', 238, '+', '', '+21%'],
  ['No-show rate', 3.2, '', '%', '-1.4%'],
] as const;
const TODAY = [
  ['Emma Wilson', 'Deep tissue · 09:00', 'confirmed', 'Paid'],
  ['Jordan Lee', 'Consultation · 11:00', 'pending', 'Pending'],
  ['Arjun Patel', 'Yoga (8/12) · 17:30', 'completed', 'Group'],
] as const;
const NAV = [
  [LayoutDashboard, 'Dashboard'],
  [CalendarDays, 'Calendar'],
  [CalendarCheck, 'Bookings'],
  [Layers, 'Services'],
  [Users, 'Team'],
  [BarChart3, 'Analytics'],
] as const;

function ProductPreview() {
  return (
    <BrowserFrame url="app.slotra.com/dashboard">
      <div className="grid md:grid-cols-[180px_1fr]">
        <aside className="hidden space-y-1 border-r bg-sidebar p-3 text-sm md:block">
          {NAV.map(([Icon, label], i) => (
            <div key={label} className={`flex h-8 items-center gap-2 rounded-md px-2 text-sidebar-foreground ${i === 0 ? 'bg-sidebar-accent font-medium text-foreground' : ''}`}>
              <Icon className="size-4" />
              {label}
            </div>
          ))}
        </aside>
        <div className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STATS.map(([label, value, prefix, suffix, delta]) => (
              <div key={label} className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-bold">
                  <AnimatedNumber value={value} prefix={prefix} suffix={suffix} duration={1.4} />
                </p>
                <p className="mt-1 text-xs text-success">{delta} from last month</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-5">
            <div className="rounded-xl border bg-card p-4 lg:col-span-3">
              <p className="text-sm font-medium">Overview</p>
              <div className="mt-4 flex h-36 items-end gap-2">
                {BARS.map((h, i) => (
                  <motion.span
                    key={i}
                    className="flex-1 origin-bottom rounded-sm bg-primary/90"
                    style={{ height: `${h}%` }}
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 + i * 0.05, duration: 0.6, ease: ease.out }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4 lg:col-span-2">
              <p className="text-sm font-medium">Today</p>
              <p className="text-xs text-muted-foreground">6 appointments</p>
              <motion.div className="mt-3 space-y-3 text-sm" variants={stagger(0.12, 0.8)} initial="hidden" whileInView="show" viewport={{ once: true }}>
                {TODAY.map(([name, meta, status, label]) => (
                  <motion.div key={name} variants={fadeUp} className="flex items-center gap-3">
                    <UserAvatar name={name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{name}</p>
                      <p className="text-xs text-muted-foreground">{meta}</p>
                    </div>
                    <StatusBadge status={status} label={label} />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

export function Hero() {
  // The preview tilts back slightly and settles as you scroll past it
  const { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 500], [12, 0]);
  const scale = useTransform(scrollY, [0, 500], [0.96, 1]);

  return (
    <section className="relative overflow-hidden">
      <div className="bg-dots pointer-events-none absolute inset-0" />
      <motion.div className="container relative flex flex-col items-center pb-16 pt-20 text-center md:pt-28" variants={stagger(0.09)} initial="hidden" animate="show">
        <motion.a variants={fadeUp} href="#features" className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-sm shadow-sm transition-colors hover:bg-accent">
          <span className="rounded-full bg-primary px-2 text-[11px] font-semibold text-primary-foreground">New</span>
          Workflow automation & round-robin teams
          <ArrowRight className="size-3.5" />
        </motion.a>
        <motion.h1 variants={fadeUp} className="mt-6 max-w-4xl text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl">
          Scheduling that runs itself.
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
          Publish your services, share a booking page and let customers pick a time that works. Slotra handles staff availability, payments, reminders and double-booking protection.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild className="group">
            <Link to="/register">
              Start for free
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/book">See a booking page</Link>
          </Button>
        </motion.div>
        <motion.p variants={fadeUp} className="mt-4 text-sm text-muted-foreground">
          Free plan · No credit card required
        </motion.p>
        <motion.div variants={fadeUp} className="mt-16 w-full max-w-5xl [perspective:1200px]">
          <motion.div style={{ rotateX, scale }} className="origin-top">
            <ProductPreview />
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
}
