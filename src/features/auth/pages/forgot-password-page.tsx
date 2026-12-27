import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { authApi } from '../api';
import { emailSchema } from '../schemas';
import { AuthHeading } from '../components/auth-heading';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: '' } });
  const mutation = useMutation({
    mutationFn: authApi.forgotPassword,
    onSuccess: () => {
      // Same message whether or not the account exists, so emails can't be probed
      toast.info('If an account exists for that email, a reset link is on its way');
      navigate('/login');
    },
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    document.title = 'Reset password — Slotra';
  }, []);

  return (
    <section>
      <AuthHeading title="Reset your password" subtitle="We'll email you a secure link to reset it" />
      <form onSubmit={handleSubmit((v) => mutation.mutate(v.email))} className="mt-6 grid gap-4" noValidate>
        <Field label="Email" htmlFor="f-email" error={formState.errors.email?.message}>
          <Input id="f-email" type="email" placeholder="name@example.com" aria-invalid={!!formState.errors.email} {...register('email')} />
        </Field>
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          Send reset link
        </Button>
        <Button variant="ghost" className="w-full" asChild>
          <Link to="/login">
            <ArrowLeft />
            Back to sign in
          </Link>
        </Button>
      </form>
    </section>
  );
}
