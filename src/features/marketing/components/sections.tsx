import { useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { Accordion } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { UserAvatar } from '@/components/user-avatar';
import { cn } from '@/lib/utils';
import { ease, spring } from '@/design-system/motion';
import { FAQS, FEATURES, INDUSTRIES, LOGOS, PLANS, STEPS, TESTIMONIALS } from '../content';

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      <p className="mt-4 text-muted-foreground">{subtitle}</p>
    </Reveal>
  );
}

export function Logos() {
  return (
    <section className="overflow-hidden border-y bg-muted/30 py-10">
      <p className="text-center text-sm text-muted-foreground">Works with the tools you already use</p>
      {/* Endless marquee: the list is doubled and slid by exactly half its width */}
      <div className="relative mt-6 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <motion.div className="flex w-max gap-12 text-sm font-medium text-muted-foreground" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}>
          {[...LOGOS, ...LOGOS].map((l, i) => (
            <span key={i} className="whitespace-nowrap">
              {l}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="features" className="container scroll-mt-16 py-24">
      <SectionTitle title="Everything you need to take bookings" subtitle="Services, staff, calendars, payments, customers and automation in one place." />
      <StaggerGroup inView each={0.06} className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <StaggerItem key={title}>
            <motion.div whileHover={{ y: -4 }} transition={spring.gentle} className="h-full">
              <Card className="group h-full p-6 transition-shadow hover:shadow-md">
                <span className="flex size-10 items-center justify-center rounded-lg border bg-background transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </Card>
            </motion.div>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-t bg-muted/30">
      <div className="container py-24">
        <SectionTitle title="Live in four steps" subtitle="Most businesses publish their booking page in under ten minutes." />
        <div className="relative mt-14">
          {/* Progress line draws across as the steps come into view */}
          <motion.div
            className="absolute left-0 right-0 top-[18px] hidden h-px origin-left bg-border md:block"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: ease.out }}
          />
          <StaggerGroup inView each={0.15} className="relative grid gap-6 md:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <StaggerItem key={title}>
                <span className={cn('flex size-9 items-center justify-center rounded-full border bg-background text-sm font-semibold', i === STEPS.length - 1 && 'border-primary bg-primary text-primary-foreground')}>{i + 1}</span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </div>
    </section>
  );
}

export function Industries() {
  const [active, setActive] = useState(INDUSTRIES[0].id);
  const ind = INDUSTRIES.find((i) => i.id === active)!;
  return (
    <section id="industries" className="container scroll-mt-16 py-24">
      <SectionTitle title="Built for the way you work" subtitle="Pick your industry to see how Slotra fits." />
      <div className="mt-10 flex justify-center overflow-x-auto pb-1">
        <Tabs value={active} onValueChange={setActive} aria-label="Industry" items={INDUSTRIES.map((i) => ({ value: i.id, label: i.name, icon: i.icon }))} />
      </div>
      <div className="mx-auto mt-6 max-w-4xl">
        <AnimatePresence mode="wait">
          <motion.div key={ind.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: ease.out }}>
            <Card>
              <CardHeader className="flex-row items-center gap-4">
                <motion.span initial={{ rotate: -12, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} transition={spring.bouncy} className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ind.icon className="size-6" />
                </motion.span>
                <div>
                  <CardTitle className="text-lg">{ind.title}</CardTitle>
                  <CardDescription className="mt-1.5">How {ind.name.toLowerCase()} businesses use Slotra</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {ind.points.map((p, i) => (
                  <motion.div key={p} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0" />
                    {p}
                  </motion.div>
                ))}
              </CardContent>
              <CardFooter>
                <Button variant="link" asChild>
                  <Link to="/book">See a sample booking page →</Link>
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function Price({ value }: { value: number }) {
  return (
    <span className="relative inline-flex overflow-hidden text-4xl font-bold tracking-tight">
      $
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={spring.snappy}>
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Pricing() {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  return (
    <section id="pricing" className="scroll-mt-16 border-t bg-muted/30">
      <div className="container py-24">
        <SectionTitle title="Simple, transparent pricing" subtitle="Start free, and upgrade when your business grows." />
        <div className="mt-8 flex justify-center">
          <Tabs
            value={cycle}
            onValueChange={setCycle}
            aria-label="Billing cycle"
            items={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: <>Yearly <span className="text-xs text-success">-20%</span></> },
            ]}
          />
        </div>
        <StaggerGroup inView each={0.1} className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-3">
          {PLANS.map((p) => {
            const price = cycle === 'yearly' ? Math.round(p.price * 0.8) : p.price;
            return (
              <StaggerItem key={p.name} className={cn(p.featured && 'md:-translate-y-3')}>
                <Card className={cn('flex h-full flex-col', p.featured && 'border-primary shadow-lg ring-1 ring-primary')}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{p.name}</CardTitle>
                      {p.featured && <Badge>Popular</Badge>}
                    </div>
                    <CardDescription>{p.desc}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="flex items-baseline gap-1">
                      <Price value={price} />
                      <span className="text-sm text-muted-foreground">{p.unit} / month</span>
                    </p>
                    <p className="mt-1 h-4 text-xs text-muted-foreground">{cycle === 'yearly' && p.price ? 'Billed annually' : ''}</p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="size-4 text-muted-foreground" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button variant={p.featured ? 'default' : 'outline'} className="w-full" asChild>
                      <Link to="/register">{p.cta}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

export function Testimonials() {
  return (
    <section className="container py-24">
      <StaggerGroup inView each={0.1} className="grid gap-4 md:grid-cols-3">
        {TESTIMONIALS.map(([quote, name, company]) => (
          <StaggerItem key={name}>
            <Card className="h-full p-6">
              <blockquote className="text-sm leading-relaxed">“{quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <UserAvatar name={name} className="size-9" />
                <div>
                  <p className="text-sm font-medium">{name}</p>
                  <p className="text-xs text-muted-foreground">{company}</p>
                </div>
              </figcaption>
            </Card>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t">
      <div className="container max-w-3xl py-24">
        <Reveal>
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Frequently asked questions</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <Accordion className="mt-10" items={FAQS.map(([q, a], i) => ({ id: String(i), title: q, content: a }))} />
        </Reveal>
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="container pb-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-xl border border-primary bg-primary px-6 py-16 text-center text-primary-foreground">
          <motion.div
            aria-hidden
            className="absolute -right-20 -top-20 size-72 rounded-full bg-primary-foreground/10 blur-2xl"
            animate={{ scale: [1, 1.2, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">Make every time slot count</h2>
          <p className="relative mx-auto mt-4 max-w-xl opacity-80">Start on the free plan. Your booking page can be live in five minutes.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="secondary" asChild>
              <Link to="/register">Get started free</Link>
            </Button>
            <Button size="lg" asChild className="border border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
              <Link to="/login">Explore the dashboard</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
