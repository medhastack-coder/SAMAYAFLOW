import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { QueryState } from '@/components/query-state';
import { showServerErrors } from '@/features/auth/form-errors';
import { defaultDuration, type CatalogService, type Location } from '@/features/services/api';
import { useLocations, useServices } from '@/features/services/hooks';
import type { Person } from '@/features/team/api';
import { useProviders } from '@/features/team/hooks';
import { formatMoney, normalisePhone, PHONE, toDateKey } from '@/lib/format';
import { ApiError } from '@/services/api/client';
import { useUiStore } from '@/stores/ui-store';
import { useCreateBooking } from '../hooks';
import { CustomerPicker, type PickedCustomer } from './customer-picker';
import { TimePicker, type ChosenTime } from './time-picker';

const schema = z
  .object({
    customerId: z.string(),
    name: z.string().trim().max(120, 'Use at most 120 characters'),
    email: z.union([z.literal(''), z.email('Enter a valid email')]),
    phone: z.string().transform(normalisePhone).refine((v) => v === '' || PHONE.test(v), 'Enter a valid phone number, with the country code'),
    serviceId: z.string(),
    durationMinutes: z.string(),
    locationId: z.string(),
    providerId: z.string(),
    startAt: z.string().min(1, 'Choose a time'),
    status: z.enum(['confirmed', 'pending']),
    note: z.string().max(5000, 'Use at most 5,000 characters'),
  })
  .refine((v) => v.customerId || v.name, { path: ['name'], message: 'Choose or type a customer' });

function BookingForm({ services, providers, locations, customer, onDone }: { services: CatalogService[]; providers: Person[]; locations: Location[]; customer: PickedCustomer | null; onDone: () => void }) {
  const create = useCreateBooking();
  const [picked, setPicked] = useState(customer);
  const [time, setTime] = useState<ChosenTime>({ date: toDateKey(new Date()), startAt: null, anyTime: false });
  const { register, handleSubmit, control, setValue, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { customerId: customer?.id ?? '', name: '', email: '', phone: '', serviceId: '', durationMinutes: '', locationId: '', providerId: '', startAt: '', status: 'confirmed' as 'confirmed' | 'pending', note: '' },
  });
  const [name, serviceId, minutes, locationId, providerId] = useWatch({ control, name: ['name', 'serviceId', 'durationMinutes', 'locationId', 'providerId'] });
  const e = formState.errors;

  // Every choice falls back to the first one that fits, so changing the service never leaves an impossible mix
  const service = services.find((s) => s.id === serviceId) ?? services[0];
  const duration = service.durations.find((d) => String(d.minutes) === minutes) ?? defaultDuration(service);
  const places = locations.filter((l) => service.locationIds.includes(l.id));
  const place = places.find((l) => l.id === locationId) ?? places[0];
  const people = providers.filter((p) => p.serviceIds.includes(service.id) && (time.anyTime || p.acceptingBookings) && (!place || p.locationIds.includes(place.id)));
  const provider = people.find((p) => p.id === providerId) ?? people[0];

  const chooseTime = (t: ChosenTime) => {
    setTime(t);
    setValue('startAt', t.startAt ?? '', { shouldValidate: formState.isSubmitted });
  };
  // Another service, length, place or person has other free times
  const clearTime = () => time.anyTime || chooseTime({ ...time, startAt: null });
  const pick = (c: PickedCustomer | null) => {
    setPicked(c);
    setValue('customerId', c?.id ?? '', { shouldValidate: formState.isSubmitted });
  };

  const submit = handleSubmit((v) => {
    if (!provider) return setError('providerId', { message: 'Nobody offers this service here yet' });
    create.mutate(
      {
        ...(picked ? { customerId: picked.id } : { customer: { name: v.name, email: v.email || null, phone: v.phone || null } }),
        serviceId: service.id,
        durationMinutes: duration.minutes,
        locationId: place?.id ?? null,
        providerId: provider.id,
        startAt: v.startAt,
        status: v.status,
        internalNotes: v.note.trim() || null,
        overrideRules: time.anyTime,
      },
      {
        onSuccess: onDone,
        onError: (err) => {
          if (!time.anyTime) chooseTime({ ...time, startAt: null });
          if (err instanceof ApiError && err.status === 409) return setError('startAt', { message: err.message });
          showServerErrors(err, ['startAt', 'providerId', 'serviceId'], setError);
        },
      },
    );
  });

  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <CustomerPicker picked={picked} onPick={pick} name={name} onName={(n) => setValue('name', n, { shouldValidate: formState.isSubmitted })} error={e.name?.message} />
      </div>
      {!picked && name.trim().length > 1 && (
        <>
          <Field label="Email" htmlFor="nb-email" error={e.email?.message}>
            <Input id="nb-email" type="email" placeholder="Optional" aria-invalid={!!e.email} {...register('email')} />
          </Field>
          <Field label="Phone" htmlFor="nb-phone" error={e.phone?.message}>
            <Input id="nb-phone" type="tel" placeholder="Optional" aria-invalid={!!e.phone} {...register('phone')} />
          </Field>
        </>
      )}
      <Field label="Service" htmlFor="nb-service" error={e.serviceId?.message} className={service.durations.length > 1 ? undefined : 'sm:col-span-2'}>
        <NativeSelect id="nb-service" {...register('serviceId', { onChange: clearTime })} value={service.id}>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {service.durations.length > 1 && (
        <Field label="Length" htmlFor="nb-length">
          <NativeSelect id="nb-length" {...register('durationMinutes', { onChange: clearTime })} value={String(duration.minutes)}>
            {service.durations.map((d) => (
              <option key={d.minutes} value={d.minutes}>
                {d.minutes} min · {formatMoney(d.price, 'Free')}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {places.length > 1 && (
        <Field label="Location" htmlFor="nb-location">
          <NativeSelect id="nb-location" {...register('locationId', { onChange: clearTime })} value={place.id}>
            {places.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field label="Provider" htmlFor="nb-provider" error={e.providerId?.message} hint={provider ? undefined : 'Nobody offers this service here yet.'}>
        <NativeSelect id="nb-provider" {...register('providerId', { onChange: clearTime })} value={provider?.id ?? ''} disabled={!provider}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Status" htmlFor="nb-status">
        <NativeSelect id="nb-status" {...register('status')}>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
        </NativeSelect>
      </Field>
      <div className="sm:col-span-2">
        <TimePicker
          search={provider ? { serviceId: service.id, durationMinutes: duration.minutes, providerId: provider.id, locationId: place?.id } : null}
          value={time}
          onChange={chooseTime}
          error={e.startAt?.message}
        />
      </div>
      <Field label="Internal note" htmlFor="nb-note" error={e.note?.message} className="sm:col-span-2">
        <Textarea id="nb-note" rows={2} placeholder="Only your team sees this" {...register('note')} />
      </Field>
      <DialogFooter className="pt-2 sm:col-span-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <LoaderCircle className="animate-spin" />}
          Create booking
        </Button>
      </DialogFooter>
    </form>
  );
}

const loading = <p className="mt-5 text-sm text-muted-foreground">Loading…</p>;

/** A booking made by the team for a customer. The server checks the time again and refuses overlaps. */
export function NewBookingDialog() {
  const open = useUiStore((s) => s.newBookingOpen);
  const customer = useUiStore((s) => s.newBookingFor);
  const setOpen = useUiStore((s) => s.setNewBookingOpen);
  const services = useServices();
  const providers = useProviders();
  const locations = useLocations();

  return (
    <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>Create an appointment for a customer.</DialogDescription>
        </DialogHeader>
        <QueryState query={services} loading={loading}>
          {(all) => (
            <QueryState query={providers} loading={loading}>
              {(people) => (
                <QueryState query={locations} loading={loading}>
                  {(places) => {
                    const offered = all.filter((s) => s.active && s.type === 'one');
                    return offered.length ? (
                      <BookingForm services={offered} providers={people} locations={places} customer={customer} onDone={() => setOpen(false)} />
                    ) : (
                      <p className="mt-5 text-sm text-muted-foreground">Publish a service first, on the Services page.</p>
                    );
                  }}
                </QueryState>
              )}
            </QueryState>
          )}
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}
