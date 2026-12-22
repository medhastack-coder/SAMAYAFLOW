import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Briefcase, Check, Dumbbell, GraduationCap, House, LoaderCircle, Scissors, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { SelectableCard } from '@/components/selectable-card';
import { cn, slugify } from '@/lib/utils';
import { detectedTimeZone } from '@/lib/format';
import { slide, spring } from '@/design-system/motion';
import { useSessionStore } from '@/stores/session-store';
import { authApi } from '../api';
import { registerSchema, workspaceSchema, type RegisterValues, type WorkspaceValues } from '../schemas';
import { AuthHeading } from '../components/auth-heading';
import { PasswordInput, PasswordMeter } from '../components/password-input';

const INDUSTRIES = [
  [Stethoscope, 'Health'],
  [Scissors, 'Beauty'],
  [Dumbbell, 'Fitness'],
  [GraduationCap, 'Education'],
  [Briefcase, 'Consulting'],
  [House, 'Home'],
] as const;

const zones = () => {
  const tz = detectedTimeZone();
  const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [tz, 'UTC'];
  return all.includes(tz) ? all : [tz, ...all];
};

function StepDot({ n, state, label }: { n: number; state: 'current' | 'done' | 'todo'; label: string }) {
  return (
    <span className={cn('flex items-center gap-2', state === 'current' ? 'font-medium' : 'text-muted-foreground')}>
      <motion.span
        layout
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors',
          state === 'current' && 'border-primary text-foreground shadow-[0_0_0_3px] shadow-primary/10',
          state === 'done' && 'border-primary bg-primary text-primary-foreground',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={state === 'done' ? 'check' : 'n'} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring.bouncy}>
            {state === 'done' ? <Check className="size-3.5" /> : n}
          </motion.span>
        </AnimatePresence>
      </motion.span>
      {label}
    </span>
  );
}

function AccountStep({ onDone }: { onDone: () => void }) {
  const { register, handleSubmit, control, formState } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', terms: false as unknown as true },
  });
  const password = useWatch({ control, name: 'password' });
  const mutation = useMutation({ mutationFn: authApi.register, onSuccess: onDone });
  const e = formState.errors;

  return (
    <form onSubmit={handleSubmit(({ terms: _t, ...v }) => mutation.mutate(v))} className="grid gap-4" noValidate>
      <AuthHeading title="Create an account" subtitle="Free on the Starter plan. No credit card needed." />
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" htmlFor="r-first" error={e.firstName?.message}>
          <Input id="r-first" placeholder="Alex" autoComplete="given-name" aria-invalid={!!e.firstName} {...register('firstName')} />
        </Field>
        <Field label="Last name" htmlFor="r-last" error={e.lastName?.message}>
          <Input id="r-last" placeholder="Morgan" autoComplete="family-name" aria-invalid={!!e.lastName} {...register('lastName')} />
        </Field>
      </div>
      <Field label="Work email" htmlFor="r-email" error={e.email?.message}>
        <Input id="r-email" type="email" placeholder="alex@studio.com" autoComplete="email" aria-invalid={!!e.email} {...register('email')} />
      </Field>
      <Field label="Password" htmlFor="r-pw" error={e.password?.message}>
        <PasswordInput id="r-pw" placeholder="At least 8 characters" autoComplete="new-password" aria-invalid={!!e.password} {...register('password')} />
        <PasswordMeter value={password} />
      </Field>
      <Field error={e.terms?.message}>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <Controller control={control} name="terms" render={({ field }) => <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!e.terms} />} />
          I agree to the Terms of Service and Privacy Policy.
        </label>
      </Field>
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        Continue
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="underline underline-offset-4 hover:text-foreground">
          Sign in
        </Link>
      </p>
    </form>
  );
}

function WorkspaceStep() {
  const navigate = useNavigate();
  const setToken = useSessionStore((s) => s.setToken);
  const [tzList] = useState(zones);
  const { register, handleSubmit, control, setValue, formState } = useForm<WorkspaceValues>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: { name: '', slug: '', industry: 'Health', timeZone: detectedTimeZone(), teamSize: 'Just me' },
  });
  const mutation = useMutation({
    mutationFn: authApi.createWorkspace,
    onSuccess: ({ token }) => {
      setToken(token);
      toast.success('Workspace created');
      navigate('/verify-email');
    },
  });
  const e = formState.errors;
  const nameField = register('name');

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid gap-4" noValidate>
      <AuthHeading title="Set up your workspace" subtitle="You can change this later in Settings." />
      <Field label="Business name" htmlFor="w-name" error={e.name?.message}>
        <Input id="w-name" placeholder="Glow Studio" aria-invalid={!!e.name} {...nameField} onChange={(ev) => (nameField.onChange(ev), setValue('slug', slugify(ev.target.value)))} />
      </Field>
      <Field label="Booking URL" htmlFor="w-slug" error={e.slug?.message}>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground">slotra.app/</span>
          <Input id="w-slug" className="rounded-l-none" placeholder="glow-studio" aria-invalid={!!e.slug} {...register('slug')} />
        </div>
      </Field>
      <Field label="Industry">
        <Controller
          control={control}
          name="industry"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Industry" className="grid grid-cols-3 gap-2">
              {INDUSTRIES.map(([Icon, name]) => (
                <SelectableCard key={name} selected={field.value === name} onClick={() => field.onChange(name)} className="flex flex-col items-center gap-1.5 py-3 text-xs font-medium">
                  <Icon className="size-4" />
                  {name}
                </SelectableCard>
              ))}
            </div>
          )}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Time zone" htmlFor="w-tz">
          <NativeSelect id="w-tz" {...register('timeZone')}>
            {tzList.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Team size" htmlFor="w-size">
          <NativeSelect id="w-size" {...register('teamSize')}>
            {['Just me', '2–5', '6–20', '20+'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        Create workspace
      </Button>
    </form>
  );
}

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    document.title = 'Create account — Slotra';
  }, []);

  return (
    <section>
      <div className="mb-6 flex items-center gap-2 text-sm">
        <StepDot n={1} label="Account" state={step === 0 ? 'current' : 'done'} />
        <span className="relative h-px flex-1 overflow-hidden bg-border">
          <motion.span className="absolute inset-0 origin-left bg-primary" initial={false} animate={{ scaleX: step }} transition={{ duration: 0.5 }} />
        </span>
        <StepDot n={2} label="Workspace" state={step === 1 ? 'current' : 'todo'} />
      </div>
      <AnimatePresence mode="wait" custom={1} initial={false}>
        <motion.div key={step} custom={1} variants={slide} initial="enter" animate="center" exit="exit">
          {step === 0 ? <AccountStep onDone={() => setStep(1)} /> : <WorkspaceStep />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
