import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { QueryState } from '@/components/query-state';
import { useSaveWorkspace, useWorkspaceSettings } from '../hooks';
import type { WorkspaceSettings } from '../api';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the business name'),
  website: z.url('Enter a full URL, including https://'),
  email: z.email('Enter a valid email'),
  phone: z.string().min(7, 'Enter a phone number'),
  address: z.string(),
  description: z.string().max(300, 'Keep it under 300 characters'),
});

function Form({ initial }: { initial: WorkspaceSettings }) {
  const save = useSaveWorkspace();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: initial });
  const { errors, isDirty } = form.formState;
  const submit = form.handleSubmit((v) => save.mutate(v, { onSuccess: (d) => form.reset(d) }));
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" htmlFor="ws-name" error={errors.name?.message}>
          <Input id="ws-name" {...form.register('name')} />
        </Field>
        <Field label="Website" htmlFor="ws-web" error={errors.website?.message}>
          <Input id="ws-web" type="url" {...form.register('website')} />
        </Field>
        <Field label="Contact email" htmlFor="ws-email" error={errors.email?.message}>
          <Input id="ws-email" type="email" {...form.register('email')} />
        </Field>
        <Field label="Phone" htmlFor="ws-phone" error={errors.phone?.message}>
          <Input id="ws-phone" type="tel" {...form.register('phone')} />
        </Field>
      </div>
      <Field label="Address" htmlFor="ws-address">
        <Input id="ws-address" {...form.register('address')} />
      </Field>
      <Field label="About" htmlFor="ws-desc" error={errors.description?.message} hint="Shown on your booking page">
        <Textarea id="ws-desc" rows={3} {...form.register('description')} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!isDirty || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function GeneralSettings() {
  const query = useWorkspaceSettings();
  return (
    <Card>
      <CardHeaderRow title="Workspace" description="Business details customers see." />
      <CardContent>
        <QueryState query={query}>{(d) => <Form initial={d} />}</QueryState>
      </CardContent>
    </Card>
  );
}
