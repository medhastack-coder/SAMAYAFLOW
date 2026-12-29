import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { CheckboxList } from '@/components/checkbox-list';
import { QueryState } from '@/components/query-state';
import { showServerErrors } from '@/features/auth/form-errors';
import type { CatalogService, Location } from '@/features/services/api';
import { useLocations, useServices } from '@/features/services/hooks';
import { normalisePhone, PHONE } from '@/lib/format';
import type { Person } from '../api';
import { useSavePerson } from '../hooks';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Use at most 120 characters'),
  title: z.string().max(120, 'Use at most 120 characters'),
  email: z.union([z.literal(''), z.email('Enter a valid email')]),
  phone: z.string().transform(normalisePhone).refine((v) => v === '' || PHONE.test(v), 'Enter a valid phone number, with the country code'),
  maxBookingsPerDay: z.string().refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 500), 'Enter 1 to 500, or leave empty'),
  serviceIds: z.array(z.string()),
  locationIds: z.array(z.string()),
});

function PersonForm({ person, services, locations, onDone }: { person: Person | null; services: CatalogService[]; locations: Location[]; onDone: () => void }) {
  const save = useSavePerson();
  const { register, handleSubmit, control, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: person?.name ?? '',
      title: person?.title ?? '',
      email: person?.email ?? '',
      phone: person?.phone ?? '',
      maxBookingsPerDay: person?.maxBookingsPerDay?.toString() ?? '',
      serviceIds: person?.serviceIds ?? [],
      // Someone new works everywhere until you say otherwise
      locationIds: person?.isProvider ? person.locationIds : locations.map((l) => l.id),
    },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const body = { ...v, title: v.title.trim() || null, email: v.email || null, phone: v.phone || null, maxBookingsPerDay: v.maxBookingsPerDay ? Number(v.maxBookingsPerDay) : null };
    const target = person?.isProvider ? { id: person.id } : person ? { memberId: person.id } : {};
    save.mutate({ ...body, ...target }, { onSuccess: onDone, onError: (err) => showServerErrors(err, ['name', 'title', 'email', 'phone', 'maxBookingsPerDay', 'serviceIds', 'locationIds'], setError) });
  });

  return (
    <form onSubmit={submit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
      <Field label="Name" htmlFor="pe-name" error={e.name?.message} hint="Customers see this name.">
        <Input id="pe-name" aria-invalid={!!e.name} {...register('name')} />
      </Field>
      <Field label="Job title" htmlFor="pe-title" error={e.title?.message}>
        <Input id="pe-title" placeholder="e.g. Senior stylist" {...register('title')} />
      </Field>
      <Field label="Email" htmlFor="pe-email" error={e.email?.message}>
        <Input id="pe-email" type="email" aria-invalid={!!e.email} {...register('email')} />
      </Field>
      <Field label="Phone" htmlFor="pe-phone" error={e.phone?.message}>
        <Input id="pe-phone" type="tel" placeholder="98765 43210" aria-invalid={!!e.phone} {...register('phone')} />
      </Field>
      <Field label="Most bookings in a day" htmlFor="pe-max" error={e.maxBookingsPerDay?.message} hint="Leave empty for no limit.">
        <Input id="pe-max" inputMode="numeric" aria-invalid={!!e.maxBookingsPerDay} {...register('maxBookingsPerDay')} />
      </Field>
      <Field label="Services" error={e.serviceIds?.message} className="sm:col-span-2">
        <Controller control={control} name="serviceIds" render={({ field }) => <CheckboxList label="Services" options={services.map((s) => ({ id: s.id, label: s.name }))} value={field.value} onChange={field.onChange} empty="You have no services yet." />} />
      </Field>
      <Field label="Works at" error={e.locationIds?.message} className="sm:col-span-2">
        <Controller control={control} name="locationIds" render={({ field }) => <CheckboxList label="Works at" options={locations.map((l) => ({ id: l.id, label: l.name }))} value={field.value} onChange={field.onChange} empty="You have no locations yet." />} />
      </Field>
      <DialogFooter className="pt-2 sm:col-span-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="animate-spin" />}
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Adds or edits someone customers can book. `person` is null for a new one. */
export function PersonDialog({ person, open, onClose }: { person: Person | null; open: boolean; onClose: () => void }) {
  const services = useServices();
  const locations = useLocations();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{person?.isProvider ? `Edit ${person.name}` : person ? `Let ${person.name} take bookings` : 'Add a provider'}</DialogTitle>
          <DialogDescription>{person ? 'Their services, locations and daily limit.' : 'Someone customers can book. They do not need a login.'}</DialogDescription>
        </DialogHeader>
        <QueryState query={services} loading={<p className="mt-5 text-sm text-muted-foreground">Loading…</p>}>
          {(s) => (
            <QueryState query={locations} loading={<p className="mt-5 text-sm text-muted-foreground">Loading…</p>}>
              {(l) => <PersonForm key={person?.id ?? 'new'} person={person} services={s} locations={l} onDone={onClose} />}
            </QueryState>
          )}
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}
