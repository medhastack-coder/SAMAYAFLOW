import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { authApi } from '../api';
import { registerSchema, type RegisterValues } from '../schemas';
import { showServerErrors } from '../form-errors';
import { AuthHeading } from '../components/auth-heading';
import { PasswordInput, PasswordMeter } from '../components/password-input';
import { SignUpSteps } from '../components/sign-up-steps';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, handleSubmit, control, setError, formState } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', terms: false as unknown as true },
  });
  const password = useWatch({ control, name: 'password' });
  const mutation = useMutation({
    mutationFn: ({ firstName, lastName, email, password }: RegisterValues) => authApi.register({ name: `${firstName} ${lastName}`, email, password }),
    // The same page whether or not the email was new, so accounts can't be discovered
    onSuccess: (_, { email }) => navigate('/verify-email', { state: { email } }),
    onError: (err) => showServerErrors(err, ['email', 'password'], setError),
  });
  const e = formState.errors;

  useEffect(() => {
    document.title = 'Create account — Slotra';
  }, []);

  return (
    <section>
      <SignUpSteps current="account" />
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid gap-4" noValidate>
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
          <PasswordInput id="r-pw" placeholder="At least 12 characters" autoComplete="new-password" aria-invalid={!!e.password} {...register('password')} />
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
    </section>
  );
}
