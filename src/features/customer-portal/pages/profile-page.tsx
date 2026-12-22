import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { useRequestDataDeletion, useUpdatePortalProfile, usePortalProfile } from '../hooks';
import type { PortalProfile } from '../api';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.email('Enter a valid email'),
  phone: z.string().regex(/^[0-9+\-\s()]{7,}$/, 'Enter a valid phone number'),
});

const REMINDERS: { key: keyof PortalProfile['reminders']; label: string; hint: string }[] = [
  { key: 'email', label: 'Email reminders', hint: '24 hours and 1 hour before' },
  { key: 'sms', label: 'SMS reminders', hint: '2 hours before' },
  { key: 'whatsapp', label: 'WhatsApp', hint: 'Confirmations and reminders' },
  { key: 'marketing', label: 'Offers and news', hint: 'At most twice a month' },
];

function ProfileForm({ profile }: { profile: PortalProfile }) {
  const update = useUpdatePortalProfile();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: profile.name, email: profile.email, phone: profile.phone } });
  const { errors, isDirty } = form.formState;
  const submit = form.handleSubmit((values) => update.mutate(values, { onSuccess: (p) => { form.reset({ name: p.name, email: p.email, phone: p.phone }); toast.success('Profile saved'); } }));

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Full name" htmlFor="p-name" error={errors.name?.message}>
        <Input id="p-name" autoComplete="name" {...form.register('name')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor="p-email" error={errors.email?.message}>
          <Input id="p-email" type="email" autoComplete="email" {...form.register('email')} />
        </Field>
        <Field label="Phone" htmlFor="p-phone" error={errors.phone?.message}>
          <Input id="p-phone" type="tel" autoComplete="tel" {...form.register('phone')} />
        </Field>
      </div>
      <Field label="Time zone" htmlFor="p-tz" hint="Detected from your browser">
        <Input id="p-tz" value={profile.timeZone.replace(/_/g, ' ')} readOnly disabled />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!isDirty || update.isPending}>
          {update.isPending && <Loader2 className="animate-spin" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}

function Reminders({ profile }: { profile: PortalProfile }) {
  const update = useUpdatePortalProfile();
  return (
    <div className="divide-y">
      {REMINDERS.map((r) => (
        <label key={r.key} className="flex cursor-pointer items-center justify-between gap-4 py-3">
          <span>
            <span className="block text-sm font-medium">{r.label}</span>
            <span className="block text-xs text-muted-foreground">{r.hint}</span>
          </span>
          <Switch checked={profile.reminders[r.key]} onCheckedChange={(v) => update.mutate({ reminders: { ...profile.reminders, [r.key]: v } })} />
        </label>
      ))}
    </div>
  );
}

export default function PortalProfilePage() {
  const query = usePortalProfile();
  const deletion = useRequestDataDeletion();
  const [confirm, confirmDialog] = useConfirm();

  return (
    <>
      <PageHeader title="Profile" description="Your details and how we contact you." />
      <QueryState query={query}>
        {(profile) => (
          <StaggerGroup className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <StaggerItem>
              <Card>
                <CardHeaderRow title="Personal details" />
                <CardContent>
                  <ProfileForm profile={profile} />
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem className="space-y-6">
              <Card>
                <CardHeaderRow title="Notifications" />
                <CardContent>
                  <Reminders profile={profile} />
                </CardContent>
              </Card>
              <Card className="border-destructive/30">
                <CardHeaderRow title="Your data" description="Ask the business to delete your account and history." />
                <CardContent>
                  <Button
                    variant="ghost-destructive"
                    className="w-full"
                    disabled={deletion.isPending}
                    onClick={async () => {
                      const ok = await confirm({ title: 'Request data deletion?', description: 'The business will remove your profile, bookings and files within 30 days. Invoices required by law are kept.', confirmLabel: 'Send request', destructive: true });
                      if (ok) deletion.mutate(undefined, { onSuccess: () => toast.success("Request sent. We'll email you when it's done.") });
                    }}
                  >
                    <Trash2 />
                    Request data deletion
                  </Button>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
      {confirmDialog}
    </>
  );
}
