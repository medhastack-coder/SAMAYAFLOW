import { useEffect } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { authApi } from '../api';
import { loginSchema, type LoginValues } from '../schemas';
import { afterSignIn, startPath, useSession, useStartSession } from '../hooks';
import { AuthHeading } from '../components/auth-heading';
import { PasswordInput } from '../components/password-input';

const DEMO = [
  ['Owner', 'alex@aurawellness.com'],
  ['Staff', 'maya@aurawellness.com'],
  ['Super admin', 'superadmin@slotra.app'],
] as const;

/** The demo accounts exist only in the in-browser mock API */
const DEMO_SIGN_IN = import.meta.env.VITE_USE_MOCKS === 'true' && !String(import.meta.env.VITE_LIVE_API ?? '').includes('/auth/');

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, handleSubmit, setValue, control, formState } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '', remember: false } });
  const startSession = useStartSession();
  const session = useSession();
  const next = params.get('next');
  const email = useWatch({ control, name: 'email' });
  const login = useMutation({
    mutationFn: async (v: LoginValues) => {
      const { twoFactorRequired } = await authApi.login(v);
      return twoFactorRequired ? null : startSession();
    },
    onSuccess: (home) =>
      home === null
        ? navigate(`/login/verify${next ? `?next=${encodeURIComponent(next)}` : ''}`, { state: { twoFactor: true } })
        : navigate(afterSignIn(home, next), { replace: true }),
    // Shown above the button
    onError: () => {},
  });

  useEffect(() => {
    document.title = 'Log in — Slotra';
  }, []);

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'correct-horse-battery', { shouldValidate: true });
  };

  const e = formState.errors;
  if (session.data && !login.isPending) return <Navigate to={afterSignIn(startPath(session.data), next)} replace />;
  return (
    <section>
      <AuthHeading title="Welcome back" subtitle="Enter your email to sign in to your account" />
      <form onSubmit={handleSubmit((v) => login.mutate(v))} className="mt-6 grid gap-4" noValidate>
        <Field label="Email" htmlFor="l-email" error={e.email?.message}>
          <Input id="l-email" type="email" autoComplete="email" placeholder="name@example.com" aria-invalid={!!e.email} {...register('email')} />
        </Field>
        <Field
          label="Password"
          htmlFor="l-pw"
          error={e.password?.message}
          aside={
            <Link to="/forgot-password" state={{ email }} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput id="l-pw" autoComplete="current-password" aria-invalid={!!e.password} {...register('password')} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Controller control={control} name="remember" render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />} />
          Stay signed in for 30 days
        </label>
        {login.isError && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
            {login.error.message}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending && <LoaderCircle className="animate-spin" />}
          Sign in
        </Button>
      </form>

      {DEMO_SIGN_IN && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-4 rounded-lg border border-dashed p-3">
          <p className="text-xs text-muted-foreground">Demo accounts (any 2FA code works)</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {DEMO.map(([label, email]) => (
              <Button key={label} variant="secondary" size="sm" onClick={() => fillDemo(email)}>
                {label}
              </Button>
            ))}
          </div>
        </motion.div>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Booked an appointment?{' '}
        <Link to="/portal" className="underline underline-offset-4 hover:text-foreground">
          Open the customer portal
        </Link>
      </p>
    </section>
  );
}
