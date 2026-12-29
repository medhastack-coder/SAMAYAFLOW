import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { useCustomers } from '@/features/customers/hooks';
import { defaultDuration } from '@/features/services/api';
import { useServices } from '@/features/services/hooks';
import { useProviders } from '@/features/team/hooks';
import { toDateKey } from '@/lib/format';
import { useUiStore } from '@/stores/ui-store';
import { useCreateBooking } from '../hooks';

const schema = z.object({
  customerName: z.string().trim().min(2, 'Enter a customer name'),
  serviceId: z.string().min(1, 'Choose a service'),
  providerId: z.string().min(1, 'Choose a provider'),
  status: z.enum(['confirmed', 'pending']),
  date: z.string().min(1, 'Pick a date'),
  time: z.string().min(1, 'Pick a time'),
  note: z.string(),
  notify: z.boolean(),
});
type Values = z.infer<typeof schema>;

const defaults = (): Values => ({ customerName: '', serviceId: '', providerId: '', status: 'confirmed', date: toDateKey(new Date()), time: '10:00', note: '', notify: true });

/** Manual booking on behalf of a customer. The server rejects overlapping times (409). */
export function NewBookingDialog() {
  const open = useUiStore((s) => s.newBookingOpen);
  const setOpen = useUiStore((s) => s.setNewBookingOpen);
  const services = useServices();
  const team = useProviders();
  const customers = useCustomers({ perPage: 100 }, open);
  const create = useCreateBooking();

  const { register, handleSubmit, control, setValue, reset, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() });
  const serviceId = useWatch({ control, name: 'serviceId' });
  const eligible = team.data?.filter((t) => t.serviceIds.includes(serviceId)) ?? [];

  // Default to the first service, then keep the provider valid for the chosen service
  useEffect(() => {
    if (!serviceId && services.data?.length) setValue('serviceId', services.data[0].id);
  }, [serviceId, services.data, setValue]);
  const firstEligible = eligible[0]?.id;
  useEffect(() => {
    if (firstEligible) setValue('providerId', firstEligible);
  }, [firstEligible, setValue]);

  const submit = handleSubmit((v) =>
    create.mutate(
      { customerName: v.customerName, serviceId: v.serviceId, providerId: v.providerId, status: v.status, start: new Date(`${v.date}T${v.time}`).toISOString(), note: v.note, notify: v.notify },
      {
        onSuccess: () => {
          setOpen(false);
          reset(defaults());
        },
      },
    ),
  );

  const e = formState.errors;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>Create an appointment on behalf of a customer.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-4" noValidate>
          <Field label="Customer" htmlFor="nb-customer" error={e.customerName?.message} className="col-span-2">
            <Input id="nb-customer" list="nb-customers" placeholder="Search or type a new name" aria-invalid={!!e.customerName} {...register('customerName')} />
            <datalist id="nb-customers">
              {customers.data?.data.map((c) => <option key={c.id} value={c.name} />)}
            </datalist>
          </Field>
          <Field label="Service" htmlFor="nb-service" className="col-span-2">
            <NativeSelect id="nb-service" {...register('serviceId')}>
              {services.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {defaultDuration(s).minutes} min
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Provider" htmlFor="nb-provider" error={e.providerId?.message}>
            <NativeSelect id="nb-provider" {...register('providerId')}>
              {eligible.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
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
          <Field label="Date" htmlFor="nb-date" error={e.date?.message}>
            <Input id="nb-date" type="date" {...register('date')} />
          </Field>
          <Field label="Time" htmlFor="nb-time" error={e.time?.message}>
            <Input id="nb-time" type="time" step={900} {...register('time')} />
          </Field>
          <Field label="Internal note" htmlFor="nb-note" className="col-span-2">
            <Textarea id="nb-note" rows={2} placeholder="Only visible to staff" {...register('note')} />
          </Field>
          <label className="col-span-2 flex items-center gap-2 text-sm">
            <Checkbox defaultChecked onCheckedChange={(c) => setValue('notify', c === true)} />
            Email a confirmation to the customer
          </label>
          <DialogFooter className="col-span-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <LoaderCircle className="animate-spin" />}
              Create booking
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
