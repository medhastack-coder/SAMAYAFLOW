import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { sessionKey } from '@/features/auth/hooks';
import type { Session } from '@/types/domain';
import { accountApi } from '../api';
import { CheckPasswordForm } from './check-password-form';
import { RecoveryCodes } from './recovery-codes';
import { ScanStep } from './scan-step';

type Step = { name: 'start' } | { name: 'scan'; otpauthUrl: string; secret: string } | { name: 'renew' } | { name: 'off' } | { name: 'codes'; codes: string[] };

const TEXT: Record<Step['name'], [title: string, description: string]> = {
  start: ['Set up two-factor sign-in', 'You need an authenticator app, such as Google Authenticator or Microsoft Authenticator. First, confirm your password.'],
  scan: ['Scan this with your app', 'Then enter the 6-digit code the app shows.'],
  renew: ['Get new recovery codes', 'Your old recovery codes will stop working.'],
  off: ['Turn off two-factor sign-in', 'Your password alone will be enough to sign in.'],
  codes: ['Save your recovery codes', 'Each code signs you in once if you lose your phone. They will not be shown again.'],
};

export function TwoFactorCard({ session }: { session: Session }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>({ name: 'start' });
  const [open, setOpen] = useState(false);
  const on = session.user.twoFactorEnabled;
  const required = session.role === 'owner' || session.role === 'superadmin';

  const show = (next: Step) => {
    setStep(next);
    setOpen(true);
  };
  const showCodes = (codes: string[]) => {
    show({ name: 'codes', codes });
    qc.invalidateQueries({ queryKey: sessionKey });
  };

  return (
    <Card>
      <CardHeaderRow
        title="Two-factor sign-in"
        description={`Asks for a code from your phone as well as your password.${required ? ' Required for owners.' : ''}`}
        action={<Badge variant={on ? 'default' : 'secondary'}>{on ? 'On' : 'Off'}</Badge>}
      />
      <CardContent className="flex flex-wrap gap-2">
        <Button variant={on ? 'outline' : 'default'} onClick={() => show({ name: 'start' })}>
          {on ? 'Move to a new phone' : 'Set up'}
        </Button>
        {on && (
          <Button variant="outline" onClick={() => show({ name: 'renew' })}>
            New recovery codes
          </Button>
        )}
        {on && !required && (
          <Button variant="ghost" onClick={() => show({ name: 'off' })}>
            Turn off
          </Button>
        )}
      </CardContent>

      {/* The codes step closes only with its own button, so a stray click cannot lose them */}
      <Dialog open={open} onOpenChange={(o) => (o || step.name !== 'codes') && setOpen(o)}>
        <DialogContent className="max-w-md" hideClose={step.name === 'codes'}>
          <DialogHeader className="mb-5">
            <DialogTitle>{TEXT[step.name][0]}</DialogTitle>
            <DialogDescription>{TEXT[step.name][1]}</DialogDescription>
          </DialogHeader>
          {step.name === 'start' && <CheckPasswordForm key="start" submitLabel="Continue" action={async (v) => show({ name: 'scan', ...(await accountApi.startTwoFactor(v.currentPassword)) })} />}
          {step.name === 'scan' && <ScanStep otpauthUrl={step.otpauthUrl} secret={step.secret} onDone={showCodes} />}
          {step.name === 'renew' && <CheckPasswordForm key="renew" submitLabel="Get new codes" action={async (v) => showCodes(await accountApi.renewRecoveryCodes(v.currentPassword))} />}
          {step.name === 'off' && (
            <CheckPasswordForm
              key="off"
              withCode
              destructive
              submitLabel="Turn off"
              action={async (v) => {
                await accountApi.turnOffTwoFactor(v);
                setOpen(false);
                toast.success('Two-factor sign-in is off');
                qc.invalidateQueries({ queryKey: sessionKey });
              }}
            />
          )}
          {step.name === 'codes' && <RecoveryCodes codes={step.codes} onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
