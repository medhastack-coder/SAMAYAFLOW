import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { emailSchema } from '../schemas';

interface Props {
  label: string;
  initial?: string;
  send: (email: string) => Promise<unknown>;
  onSent: (email: string) => void;
}

/** One email address and a button that sends something to it. */
export function EmailForm({ label, initial = '', send, onSent }: Props) {
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: initial } });
  const mutation = useMutation({ mutationFn: send, onSuccess: (_, email) => onSent(email), onError: (err) => toast.error(err.message) });
  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v.email))} className="mt-6 grid gap-4 text-left" noValidate>
      <Field label="Email" htmlFor="f-email" error={formState.errors.email?.message}>
        <Input id="f-email" type="email" autoComplete="email" placeholder="name@example.com" aria-invalid={!!formState.errors.email} {...register('email')} />
      </Field>
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        {label}
      </Button>
    </form>
  );
}
