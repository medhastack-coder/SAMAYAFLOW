import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Loader2, MapPin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/misc';
import { ErrorState } from '@/components/query-state';
import { LogoMark, ThemeToggle } from '@/components/brand';
import { ApiError } from '@/services/api/client';
import { fadeUp, slide, stagger } from '@/design-system/motion';
import { useConfirmBooking, useHoldSlot, usePublicBusiness } from '../hooks';
import type { PublicBusiness } from '../api';
import { isFree, STEP, useBookingWizard, type Details } from '../wizard';
import { Stepper } from '../components/stepper';
import { ServiceStep } from '../components/service-step';
import { ProviderStep } from '../components/provider-step';
import { DateTimeStep } from '../components/datetime-step';
import { DetailsStep, DETAILS_FORM_ID } from '../components/details-step';
import { PaymentStep } from '../components/payment-step';
import { DoneStep } from '../components/done-step';
import { AboutCard, ReviewsCard, SummaryCard } from '../components/sidebar-cards';

export default function BookingPage() {
  const { slug = '' } = useParams();
  const query = usePublicBusiness(slug);

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="container flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <LogoMark />
            <span className="truncate">{query.data?.business.name ?? 'Booking'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <NativeSelect aria-label="Language" defaultValue="en" className="h-8 w-auto text-xs">
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="hi">हिन्दी</option>
            </NativeSelect>
            <ThemeToggle size="icon-sm" />
            <Button variant="outline" size="sm" asChild>
              <Link to="/portal">My bookings</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="container py-8">
        {query.isPending ? (
          <BookingSkeleton />
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
        ) : (
          <Wizard slug={slug} data={query.data} />
        )}
      </main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">
        Powered by{' '}
        <Link to="/" className="font-medium text-foreground hover:underline">
          Slotra
        </Link>
      </footer>
    </div>
  );
}

function BookingSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]" aria-busy="true">
      <div className="space-y-4">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-[460px] rounded-xl" />
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

function Wizard({ slug, data }: { slug: string; data: PublicBusiness }) {
  const [params] = useSearchParams();
  const preselected = data.services.find((s) => s.id === params.get('service')) ?? null;
  const { state, update, selectService, go, goTo } = useBookingWizard(preselected);
  const hold = useHoldSlot(slug);
  const confirm = useConfirmBooking(slug);
  const stepperRef = useRef<HTMLDivElement>(null);
  const { business } = data;

  // Bring the stepper into view whenever the step changes (mobile users are often scrolled down)
  useEffect(() => {
    const el = stepperRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth' });
  }, [state.step]);

  const providers = data.providers.filter((p) => !state.service || p.services.includes(state.service.id));

  const book = (holdId?: string, details = state.details) => {
    if (!state.service || !state.slot || !state.duration || !details) return;
    confirm.mutate(
      {
        holdId,
        serviceId: state.service.id,
        providerId: state.provider?.id ?? 'any',
        start: state.slot,
        duration: state.duration,
        name: details.name,
        email: details.email,
        phone: details.phone,
        notes: details.notes,
        guests: details.guests,
        pay: state.pay,
        gateway: state.gateway,
        coupon: state.coupon ?? undefined,
      },
      {
        onSuccess: (confirmation) => {
          update({ confirmation, hold: null });
          goTo(STEP.done);
        },
        onError: (err) => {
          toast.error(err.message);
          if (err instanceof ApiError && err.status === 409) {
            update({ hold: null, slot: null });
            goTo(STEP.datetime);
          }
        },
      },
    );
  };

  const onDetails = (details: Details) => {
    update({ details });
    if (isFree(state)) {
      book(undefined, details);
      return;
    }
    // Hold the slot for 10 minutes while the visitor pays
    hold.mutate(
      { serviceId: state.service!.id, providerId: state.provider?.id ?? 'any', start: state.slot!, duration: state.duration! },
      {
        onSuccess: (h) => {
          update({ hold: h });
          go(1);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const onHoldExpired = () => {
    toast.error('Your hold expired. Please pick a time again.');
    update({ hold: null, slot: null });
    goTo(STEP.datetime);
  };

  const canContinue = [!!state.service, !!state.provider, !!state.slot, true, true][state.step] ?? false;
  const busy = hold.isPending || confirm.isPending;

  const footer =
    state.step === STEP.done ? null : (
      <div className="flex items-center justify-between border-t px-6 py-4">
        <Button variant="ghost" onClick={() => go(-1)} disabled={state.step === 0 || busy} className={state.step === 0 ? 'invisible' : ''}>
          <ArrowLeft />
          Back
        </Button>
        {state.step === STEP.details ? (
          <Button type="submit" form={DETAILS_FORM_ID} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            Continue
            <ArrowRight />
          </Button>
        ) : state.step === STEP.payment ? (
          <Button onClick={() => book(state.hold?.holdId)} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            Confirm & pay
          </Button>
        ) : (
          <Button onClick={() => go(1)} disabled={!canContinue}>
            Continue
            <ArrowRight />
          </Button>
        )}
      </div>
    );

  return (
    <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <motion.div variants={fadeUp}>
          <h1 className="text-2xl font-bold tracking-tight">{business.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Star className="size-4 fill-warning text-warning" />
              <b className="text-foreground">{business.rating}</b> ({business.reviewCount} reviews)
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="size-4" />
              {business.address}
            </span>
            <span className="text-success">Open until {business.openUntil}</span>
          </div>
        </motion.div>
        <motion.div variants={fadeUp}>
          <Card className="overflow-hidden">
            <div className="border-b px-6 py-4">
              <Stepper ref={stepperRef} step={state.step} />
            </div>
            <CardContent className="relative overflow-hidden pt-6">
              <AnimatePresence mode="wait" custom={state.dir} initial={false}>
                <motion.div key={state.step} custom={state.dir} variants={slide} initial="enter" animate="center" exit="exit">
                  {state.step === STEP.service && <ServiceStep services={data.services} selected={state.service} duration={state.duration} onSelect={selectService} />}
                  {state.step === STEP.provider && (
                    <ProviderStep providers={providers} selectedId={state.provider?.id ?? null} onSelect={(p) => update({ provider: p, date: null, slot: null })} />
                  )}
                  {state.step === STEP.datetime && <DateTimeStep slug={slug} state={state} onChange={update} />}
                  {state.step === STEP.details && <DetailsStep initial={state.details} onSubmit={onDetails} />}
                  {state.step === STEP.payment && <PaymentStep slug={slug} state={state} onChange={update} onExpire={onHoldExpired} />}
                  {state.step === STEP.done && <DoneStep state={state} />}
                </motion.div>
              </AnimatePresence>
            </CardContent>
            {footer}
          </Card>
        </motion.div>
      </div>
      <motion.aside variants={fadeUp} className="space-y-6">
        <SummaryCard state={state} />
        <AboutCard business={business} />
        <ReviewsCard reviews={business.reviews} />
      </motion.aside>
    </motion.div>
  );
}
