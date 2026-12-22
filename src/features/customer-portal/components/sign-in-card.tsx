import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { LogoMark } from '@/components/brand';
import { slide } from '@/design-system/motion';
import { useCreatePortalSession, useRequestMagicLink } from '../hooks';

const schema = z.object({ email: z.email('Enter a valid email address') });

/** Passwordless sign-in: the customer gets a one-time link by email. */
export function SignInCard() {
  const [params, setParams] = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const request = useRequestMagicLink();
  const session = useCreatePortalSession();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  // Arriving from the emailed link: /portal?code=...
  const code = params.get('code');
  useEffect(() => {
    if (!code) return;
    session.mutate(code, { onSettled: () => setParams({}, { replace: true }) });
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = form.handleSubmit(({ email }) => request.mutate(email, { onSuccess: () => setSentTo(email) }));

  return (
    <div className="grid min-h-svh place-items-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm overflow-hidden">
        <CardContent className="pt-8">
          <LogoMark className="mx-auto size-10" />
          <AnimatePresence mode="wait" custom={1} initial={false}>
            {sentTo ? (
              <motion.div key="sent" custom={1} variants={slide} initial="enter" animate="center" exit="exit" className="mt-5 text-center">
                <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }}>
                  <MailCheck className="mx-auto size-8 text-success" />
                </motion.div>
                <h1 className="mt-3 text-lg font-semibold">Check your inbox</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  We sent a sign-in link to <b className="text-foreground">{sentTo}</b>. It works once and expires in 15 minutes.
                </p>
                {import.meta.env.VITE_USE_MOCKS === 'true' && (
                  <Button className="mt-5 w-full" onClick={() => session.mutate('demo')} disabled={session.isPending}>
                    {session.isPending && <Loader2 className="animate-spin" />}
                    Open the link (demo)
                  </Button>
                )}
                <Button variant="ghost" className="mt-2 w-full" onClick={() => setSentTo(null)}>
                  Use a different email
                </Button>
              </motion.div>
            ) : (
              <motion.form key="form" custom={1} variants={slide} initial="enter" animate="center" exit="exit" onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <div className="text-center">
                  <h1 className="text-lg font-semibold">Manage your bookings</h1>
                  <p className="mt-1 text-sm text-muted-foreground">No password needed. We'll email you a secure link.</p>
                </div>
                <Field label="Email" htmlFor="portal-email" error={form.formState.errors.email?.message}>
                  <Input id="portal-email" type="email" autoComplete="email" placeholder="you@example.com" {...form.register('email')} />
                </Field>
                <Button type="submit" className="w-full" disabled={request.isPending || session.isPending}>
                  {(request.isPending || session.isPending) && <Loader2 className="animate-spin" />}
                  Email me a sign-in link
                </Button>
              </motion.form>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}
