import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { showServerErrors } from '@/features/auth/form-errors';
import type { Person } from '../api';
import { useInvite } from '../hooks';

const schema = z.object({ email: z.email('Enter a valid email'), role: z.enum(['admin', 'staff']) });

function InviteForm({ provider, canInviteAdmin, onDone }: { provider: Person | null; canInviteAdmin: boolean; onDone: () => void }) {
  const invite = useInvite();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: provider?.email ?? '', role: 'staff' as const } });
  const submit = form.handleSubmit((v) =>
    invite.mutate({ ...v, providerId: provider?.isProvider ? provider.id : undefined }, { onSuccess: onDone, onError: (err) => showServerErrors(err, ['email'], form.setError) }),
  );
  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader>
        <DialogTitle>{provider ? `Invite ${provider.name} to sign in` : 'Invite a team member'}</DialogTitle>
        <DialogDescription>They'll get an email with a link that works for 7 days.</DialogDescription>
      </DialogHeader>
      <div className="mt-5 space-y-4">
        <Field label="Email" htmlFor="invite-email" error={form.formState.errors.email?.message}>
          <Input id="invite-email" type="email" placeholder="name@company.com" {...form.register('email')} />
        </Field>
        <Field label="Role" htmlFor="invite-role" hint="Admins manage the workspace; employees see their own schedule.">
          <NativeSelect id="invite-role" {...form.register('role')}>
            <option value="staff">Employee</option>
            {canInviteAdmin && <option value="admin">Admin</option>}
          </NativeSelect>
        </Field>
      </div>
      <DialogFooter className="mt-6">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={invite.isPending}>
          {invite.isPending ? <Loader2 className="animate-spin" /> : <Mail />}
          Send invite
        </Button>
      </DialogFooter>
    </form>
  );
}

/** With a provider, the invitation gives that person a login. With an open invitation, it sends a new link. */
export function InviteDialog({ open, provider, canInviteAdmin, onClose }: { open: boolean; provider: Person | null; canInviteAdmin: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <InviteForm key={provider?.id ?? 'new'} provider={provider} canInviteAdmin={canInviteAdmin} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}
