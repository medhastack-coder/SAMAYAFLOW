import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/features/auth/components/password-input';
import { showServerErrors } from '@/features/auth/form-errors';
import { checkPasswordSchema, type CheckPasswordValues } from '../schemas';

interface CheckPasswordFormProps {
  submitLabel: string;
  destructive?: boolean;
  /** Also ask for an authenticator or recovery code */
  withCode?: boolean;
  action: (values: CheckPasswordValues) => Promise<void>;
}

/** Asks for the password again before a sensitive change. */
export function CheckPasswordForm({ submitLabel, destructive, withCode, action }: CheckPasswordFormProps) {
  const { register, handleSubmit, setError, formState } = useForm<CheckPasswordValues>({ resolver: zodResolver(checkPasswordSchema), defaultValues: { currentPassword: '', code: '' } });
  const run = useMutation({ mutationFn: action, onError: (err) => showServerErrors(err, ['currentPassword', 'code'], setError) });
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => run.mutate(v))} className="grid gap-4" noValidate>
      <Field label="Current password" htmlFor="c-pw" error={e.currentPassword?.message}>
        <PasswordInput id="c-pw" autoComplete="current-password" aria-invalid={!!e.currentPassword} {...register('currentPassword')} />
      </Field>
      {withCode && (
        <Field label="Code" htmlFor="c-code" error={e.code?.message} hint="From your authenticator app, or a recovery code.">
          <Input id="c-code" autoComplete="one-time-code" aria-invalid={!!e.code} {...register('code')} />
        </Field>
      )}
      <DialogFooter>
        <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={run.isPending}>
          {run.isPending && <LoaderCircle className="animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
