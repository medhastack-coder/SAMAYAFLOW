import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/misc';
import { authApi } from '../api';
import { loginSchema, type LoginValues } from '../schemas';
import { useStartSession } from '../hooks';
import { AuthHeading } from '../components/auth-heading';
import { PasswordInput } from '../components/password-input';

const DEMO = [
  ['Owner', 'alex@aurawellness.com'],
  ['Staff', 'maya@aurawellness.com'],
  ['Super admin', 'superadmin@slotra.app'],
] as const;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="currentColor" d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.08 1.08-2.76 2.25-5.7 2.25-4.55 0-8.11-3.67-8.11-8.22s3.56-8.22 8.11-8.22c2.45 0 4.25.96 5.57 2.21l2.31-2.31C18.81 2.08 16.17.8 12.48.8 5.86.8.31 6.19.31 12.81s5.55 12.01 12.17 12.01c3.58 0 6.28-1.18 8.39-3.37 2.17-2.17 2.85-5.22 2.85-7.68 0-.76-.06-1.47-.18-2.05H12.48z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="currentColor" d="M2 2h9.5v9.5H2zM12.5 2H22v9.5h-9.5zM2 12.5h9.5V22H2zM12.5 12.5H22V22h-9.5z" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, handleSubmit, setValue, control, formState } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '', remember: true } });
  const startSession = useStartSession();
  const next = params.get('next');
  const login = useMutation({
    mutationFn: async (v: LoginValues) => {
      const { twoFactorRequired } = await authApi.login({ email: v.email, password: v.password });
      return twoFactorRequired ? null : startSession();
    },
    onSuccess: (home) =>
      home === null
        ? navigate(`/login/verify${next ? `?next=${encodeURIComponent(next)}` : ''}`, { state: { twoFactor: true } })
        : navigate(home === '/welcome' ? home : (next ?? home), { replace: true }),
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    document.title = 'Log in — Slotra';
  }, []);

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'correct-horse-battery', { shouldValidate: true });
  };

  const e = formState.errors;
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
            <Link to="/forgot-password" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput id="l-pw" autoComplete="current-password" aria-invalid={!!e.password} {...register('password')} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Controller control={control} name="remember" render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />} />
          Remember me
        </label>
        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending && <LoaderCircle className="animate-spin" />}
          Sign in
        </Button>
      </form>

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

      <div className="relative my-6">
        <Separator />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-xs uppercase text-muted-foreground">Or continue with</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline">
          <GoogleIcon />
          Google
        </Button>
        <Button variant="outline">
          <MicrosoftIcon />
          Microsoft
        </Button>
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Booked an appointment?{' '}
        <Link to="/portal" className="underline underline-offset-4 hover:text-foreground">
          Open the customer portal
        </Link>
      </p>
    </section>
  );
}
