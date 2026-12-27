import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { showServerErrors } from '@/features/auth/form-errors';
import { accountApi } from '../api';
import { codeSchema, type CodeValues } from '../schemas';

/** The QR code is drawn in the browser, so the secret is never sent to another service. */
export function ScanStep({ otpauthUrl, secret, onDone }: { otpauthUrl: string; secret: string; onDone: (codes: string[]) => void }) {
  const { register, handleSubmit, setError, formState } = useForm<CodeValues>({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } });
  const confirm = useMutation({
    mutationFn: ({ code }: CodeValues) => accountApi.confirmTwoFactor(code),
    onSuccess: onDone,
    onError: (err) => showServerErrors(err, ['code'], setError),
  });
  return (
    <form onSubmit={handleSubmit((v) => confirm.mutate(v))} className="grid gap-4" noValidate>
      {/* Always dark on light, because many scanners cannot read inverted codes */}
      <div className="mx-auto rounded-lg border bg-white p-3">
        <QRCodeSVG value={otpauthUrl} size={176} title="QR code for your authenticator app" />
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Can't scan it? Type this key into the app:
        <span className="mt-1 block break-all font-mono text-foreground">{secret.match(/.{1,4}/g)?.join(' ')}</span>
      </p>
      <Field label="Code from the app" htmlFor="s-code" error={formState.errors.code?.message}>
        <Input id="s-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-invalid={!!formState.errors.code} {...register('code')} />
      </Field>
      <DialogFooter>
        <Button type="submit" disabled={confirm.isPending}>
          {confirm.isPending && <LoaderCircle className="animate-spin" />}
          Turn on
        </Button>
      </DialogFooter>
    </form>
  );
}
