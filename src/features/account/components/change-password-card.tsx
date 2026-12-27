import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { PasswordInput, PasswordMeter } from '@/features/auth/components/password-input';
import { showServerErrors } from '@/features/auth/form-errors';
import { accountApi } from '../api';
import { changePasswordSchema, type ChangePasswordValues } from '../schemas';

export function ChangePasswordCard() {
  const { register, handleSubmit, control, reset, setError, formState } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '' },
  });
  const password = useWatch({ control, name: 'password' });
  const change = useMutation({
    mutationFn: accountApi.changePassword,
    onSuccess: () => {
      reset();
      toast.success('Password changed. Your other devices are signed out.');
    },
    onError: (err) => showServerErrors(err, ['currentPassword', 'password'], setError),
  });
  const e = formState.errors;

  return (
    <Card>
      <CardHeaderRow title="Password" description="Changing it signs you out on every other device." />
      <CardContent>
        <form onSubmit={handleSubmit((v) => change.mutate(v))} className="grid max-w-sm gap-4" noValidate>
          <Field label="Current password" htmlFor="a-current" error={e.currentPassword?.message}>
            <PasswordInput id="a-current" autoComplete="current-password" aria-invalid={!!e.currentPassword} {...register('currentPassword')} />
          </Field>
          <Field label="New password" htmlFor="a-new" error={e.password?.message}>
            <PasswordInput id="a-new" autoComplete="new-password" aria-invalid={!!e.password} {...register('password')} />
            <PasswordMeter value={password} />
          </Field>
          <Button type="submit" className="justify-self-start" disabled={change.isPending}>
            {change.isPending && <LoaderCircle className="animate-spin" />}
            Change password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
