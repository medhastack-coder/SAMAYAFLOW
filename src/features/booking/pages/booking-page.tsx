import { useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, CalendarX2, LoaderCircle } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/query-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { fadeUp, slide, stagger } from '@/design-system/motion';
import { ApiError } from '@/services/api/client';
import type { PublicPage } from '../api';
import { useBook, useHoldTime, usePublicPage } from '../hooks';
import { heldTime, searchOf, STEP, useBookingWizard, type Details } from '../wizard';
import { DateTimeStep } from '../components/datetime-step';
import { DetailsStep, DETAILS_FORM_ID } from '../components/details-step';
import { DoneStep } from '../components/done-step';
import { ProviderStep } from '../components/provider-step';
import { PublicShell } from '../components/public-shell';
import { ServiceStep } from '../components/service-step';
import { AboutCard, SummaryCard } from '../components/sidebar-cards';
import { Stepper } from '../components/stepper';

export default function BookingPage() {
  const { slug = '' } = useParams();
  const query = usePublicPage(slug);
  const page = query.data;

  useEffect(() => {
    if (!page) return;
    document.title = page.seoTitle ?? `Book at ${page.name}`;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = page.seoDescription ?? page.headline ?? `Book an appointment at ${page.name}.`;
  }, [page]);

  const missing = query.error instanceof ApiError && query.error.status === 404;
  return (
    <PublicShell title={page?.name ?? 'Booking'} accent={page?.accentColor}>
      {page ? (
        page.services.length ? (
          <Wizard key={page.slug} page={page} />
        ) : (
          <EmptyState icon={CalendarX2}>
            <h1 className="font-medium text-foreground">Nothing to book right now</h1>
            <p>{page.name} has no services open for online booking at the moment.</p>
          </EmptyState>
        )
      ) : missing ? (
        <EmptyState icon={CalendarX2}>
          <h1 className="font-medium text-foreground">This booking page is not available</h1>
          <p>Check the address, or contact the business.</p>
        </EmptyState>
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]" aria-busy="true" aria-label="Loading">
          <div className="space-y-4">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-[460px] rounded-xl" />
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      )}
    </PublicShell>
  );
}

/** The sticky header covers this much of the top, in pixels */
const HEADER = 64;

function Wizard({ page }: { page: PublicPage }) {
  const [params] = useSearchParams();
  const { state, update, selectService, goTo } = useBookingWizard(page, page.services.find((s) => s.id === params.get('service')) ?? null);
  const hold = useHoldTime(page.slug);
  const book = useBook(page.slug);
  const stepper = useRef<HTMLDivElement>(null);

  // Phone users are often scrolled down when the step changes
  useEffect(() => {
    if (stepper.current && stepper.current.getBoundingClientRect().top < HEADER) stepper.current.scrollIntoView({ behavior: 'smooth' });
  }, [state.step]);

  const chooseTimeAgain = (message: string) => {
    toast.error(message);
    update({ startAt: null });
    goTo(STEP.datetime);
  };

  /** Keeps the chosen time for this visitor while they fill in the form */
  const holdTime = () => {
    const search = searchOf(state);
    if (!search || !state.startAt) return;
    const held = heldTime(state);
    if (held && held.startAt === state.startAt && Date.parse(held.expiresAt) > Date.now()) return goTo(STEP.details);
    const replaces = state.hold ? { holdId: state.hold.holdId, holdToken: state.hold.holdToken } : undefined;
    hold.mutate(
      { ...search, startAt: state.startAt, replaces },
      {
        onSuccess: (h) => {
          update({ hold: { ...h, search: JSON.stringify(search) } });
          goTo(STEP.details);
        },
        onError: (err) => (err instanceof ApiError && err.status === 409 ? chooseTimeAgain(err.message) : toast.error(err.message)),
      },
    );
  };

  const submit = ({ marketing, notes, ...details }: Details) => {
    update({ details: { ...details, notes, marketing } });
    if (!state.hold) return;
    const { holdId, holdToken } = state.hold;
    book.mutate(
      { ...details, holdId, holdToken, notes: notes || null, timeZone: state.tz, termsVersion: page.termsVersion, marketingConsent: marketing },
      {
        onSuccess: (booking) => {
          update({ booking, hold: null });
          goTo(STEP.done);
        },
        onError: (err) => {
          if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
            update({ hold: null });
            chooseTimeAgain(err.status === 409 ? err.message : 'Your held time has ended. Please choose a time again.');
          } else if (!(err instanceof ApiError && err.fields)) toast.error(err.message);
        },
      },
    );
  };

  const busy = hold.isPending || book.isPending;
  const ready = [!!state.service, !!searchOf(state), !!state.startAt][state.step] ?? true;
  const next = () => (state.step === STEP.datetime ? holdTime() : goTo(state.step + 1));

  return (
    <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <motion.div variants={fadeUp}>
          <h1 className="break-words text-2xl font-bold tracking-tight">{page.headline ?? `Book at ${page.name}`}</h1>
          {page.headline && <p className="mt-1 text-sm text-muted-foreground">{page.name}</p>}
        </motion.div>
        <motion.div variants={fadeUp}>
          <Card className="overflow-hidden">
            <div className="border-b px-4 py-4 sm:px-6">
              <Stepper ref={stepper} step={state.step} />
            </div>
            <CardContent className="relative overflow-hidden px-4 pt-6 sm:px-6">
              <AnimatePresence mode="wait" custom={state.dir} initial={false}>
                <motion.div key={state.step} custom={state.dir} variants={slide} initial="enter" animate="center" exit="exit">
                  {state.step === STEP.service && <ServiceStep services={page.services} selected={state.service} minutes={state.minutes} onSelect={selectService} />}
                  {state.step === STEP.provider && <ProviderStep page={page} state={state} onChange={update} />}
                  {state.step === STEP.datetime && <DateTimeStep page={page} state={state} onChange={update} />}
                  {state.step === STEP.details && (
                    <DetailsStep business={page.name} initial={state.details} expiresAt={state.hold?.expiresAt ?? null} errors={book.error instanceof ApiError ? book.error.fields : undefined} onSubmit={submit} />
                  )}
                  {state.step === STEP.done && <DoneStep state={state} />}
                </motion.div>
              </AnimatePresence>
            </CardContent>
            {state.step !== STEP.done && (
              <div className="flex items-center justify-between border-t px-4 py-4 sm:px-6">
                <Button variant="ghost" onClick={() => goTo(state.step - 1)} disabled={state.step === STEP.service || busy} className={state.step === STEP.service ? 'invisible' : ''}>
                  <ArrowLeft />
                  Back
                </Button>
                {state.step === STEP.details ? (
                  <Button type="submit" form={DETAILS_FORM_ID} disabled={busy}>
                    {busy && <LoaderCircle className="animate-spin" />}
                    {state.service?.requiresApproval ? 'Send request' : 'Confirm booking'}
                  </Button>
                ) : (
                  <Button onClick={next} disabled={!ready || busy}>
                    {busy && <LoaderCircle className="animate-spin" />}
                    Continue
                    <ArrowRight />
                  </Button>
                )}
              </div>
            )}
          </Card>
        </motion.div>
      </div>
      <motion.aside variants={fadeUp} className="min-w-0 space-y-6">
        {state.step !== STEP.done && <SummaryCard page={page} state={state} />}
        <AboutCard page={page} />
      </motion.aside>
    </motion.div>
  );
}
