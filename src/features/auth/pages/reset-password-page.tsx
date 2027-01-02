import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LoaderCircle, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ApiError } from '@/services/api/client';
import { authApi } from '../api';
import { newPasswordSchema, type NewPasswordValues } from '../schemas';
import { showServerErrors } from '../form-errors';
import { useLinkHash } from '../hooks';
import { AuthHeading } from '../components/auth-heading';
import { PasswordInput, PasswordMeter } from '../components/password-input';

/** Opened from the link in the reset email: /reset-password#email=…&token=… */
export default function ResetPasswordPage() {
  const hash = useLinkHash();
  return <ResetForm key={hash} hash={hash} />;
}

function ResetForm({ hash }: { hash: string }) {
  const navigate = useNavigate();
  const link = new URLSearchParams(hash.slice(1));
  const email = link.get('email');
  const token = link.get('token');
  const { register, handleSubmit, control, setError, formState } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: '' } });
  const password = useWatch({ control, name: 'password' });
  const reset = useMutation({
    mutationFn: ({ password }: NewPasswordValues) => authApi.resetPassword({ email: email!, token: token!, password }),
    onSuccess: () => {
      toast.success('Password changed. Sign in with your new password.');
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      if (!(err instanceof ApiError && err.fields?.token)) showServerErrors(err, ['password'], setError);
    },
  });

  useEffect(() => {
    document.title = 'Choose a new password — Slotra';
  }, []);

  if (!email || !token) return <Navigate to="/forgot-password" replace />;

  const linkError = reset.error instanceof ApiError ? reset.error.fields?.token : undefined;
  if (linkError) {
    return (
      <section className="text-center">
        <AuthHeading icon={MailX} title="This link did not work" subtitle={linkError} />
        <p className="mt-4 text-sm text-muted-foreground">If you asked more than once, use the newest email.</p>
        <Button className="mt-6 w-full" asChild>
          <Link to="/forgot-password" state={{ email }}>
            Get a new link
          </Link>
        </Button>
      </section>
    );
  }

  return (
    <section>
      <AuthHeading title="Choose a new password" subtitle={`For ${email}. This signs you out everywhere else.`} />
      <form onSubmit={handleSubmit((v) => reset.mutate(v))} className="mt-6 grid gap-4" noValidate>
        <Field label="New password" htmlFor="n-pw" error={formState.errors.password?.message}>
          <PasswordInput id="n-pw" placeholder="At least 12 characters" autoComplete="new-password" aria-invalid={!!formState.errors.password} {...register('password')} />
          <PasswordMeter value={password} />
        </Field>
        <Button type="submit" className="w-full" disabled={reset.isPending}>
          {reset.isPending && <LoaderCircle className="animate-spin" />}
          Change password
        </Button>
      </form>
    </section>
  );
}
