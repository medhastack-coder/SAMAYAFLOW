import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Globe, Phone, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/misc';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { money } from '@/lib/format';
import { fmtDate, fmtTime } from '../time';
import type { PublicBusiness } from '../api';
import { dueNow, endOf, isFree, priceOf, type WizardState } from '../wizard';

export function SummaryCard({ state }: { state: WizardState }) {
  const s = state.service;
  const end = endOf(state);
  const rows: [string, string][] = s
    ? [
        ['Service', s.name],
        ['Duration', `${state.duration} min`],
        ...(state.provider ? [['Provider', state.provider.name] as [string, string]] : []),
        ...(state.slot && end
          ? ([
              ['Date', fmtDate(state.slot, state.tz, { weekday: 'short', month: 'short', day: 'numeric' })],
              ['Time', `${fmtTime(state.slot, state)} – ${fmtTime(end, state)}`],
            ] as [string, string][])
          : []),
        ['Location', s.mode === 'online' ? 'Google Meet' : 'Studio'],
        ...(state.discount ? [['Discount', '−' + money(priceOf(state) * state.discount)] as [string, string]] : []),
      ]
    : [];
  const due = dueNow(state);

  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader className="pb-4">
        <CardTitle>Booking summary</CardTitle>
      </CardHeader>
      <CardContent>
        {!s ? (
          <p className="text-sm text-muted-foreground">Select a service to get started.</p>
        ) : (
          <>
            <div className="divide-y text-sm">
              <AnimatePresence initial={false}>
                {rows.map(([label, value]) => (
                  <motion.div key={label} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="flex justify-between gap-4 py-2">
                      <span className="text-muted-foreground">{label}</span>
                      <motion.span key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-right font-medium">
                        {value}
                      </motion.span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <Separator className="my-3" />
            <div className="flex items-end justify-between">
              <span className="text-sm text-muted-foreground">{state.pay === 'deposit' && !isFree(state) ? 'Due today' : 'Total'}</span>
              <span className="text-2xl font-bold tracking-tight">{due === 0 ? 'Free' : <AnimatedNumber value={due} prefix="$" duration={0.5} />}</span>
            </div>
            {state.slot && <p className="mt-2 text-xs text-muted-foreground">Times shown in {state.tz.replace(/_/g, ' ')}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function AboutCard({ business }: { business: PublicBusiness['business'] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>About</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="leading-relaxed text-muted-foreground">{business.about}</p>
        <Separator />
        <div className="space-y-2 text-muted-foreground">
          <p className="flex items-center gap-2">
            <Clock className="size-4" />
            {business.hours}
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-4" />
            {business.phone}
          </p>
          <p className="flex items-center gap-2">
            <Globe className="size-4" />
            {business.website}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/** Rotating reviews, one every five seconds */
export function ReviewsCard({ reviews }: { reviews: PublicBusiness['business']['reviews'] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % reviews.length), 5000);
    return () => clearInterval(t);
  }, [reviews.length]);
  const r = reviews[i];
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Reviews</CardTitle>
      </CardHeader>
      <CardContent className="min-h-[120px]">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3 }}>
            <div className="flex gap-0.5 text-warning">
              {Array.from({ length: 5 }, (_, k) => (
                <Star key={k} className="size-3.5 fill-current" />
              ))}
            </div>
            <p className="mt-2 text-sm leading-relaxed">“{r.text}”</p>
            <p className="mt-2 text-xs text-muted-foreground">{r.author}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 flex gap-1.5">
          {reviews.map((_, k) => (
            <button key={k} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} className="h-1.5 rounded-full bg-muted transition-all" style={{ width: k === i ? 16 : 6, background: k === i ? 'var(--foreground)' : undefined }} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
