import { useEffect, type ReactNode } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { Check, LoaderCircle, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { CheckboxList } from '@/components/checkbox-list';
import { SERVICE_COLORS, spring } from '@/design-system';
import { useSession } from '@/features/auth/hooks';
import { showServerErrors } from '@/features/auth/form-errors';
import { useProviders } from '@/features/team/hooks';
import { toMajor, toMinor } from '@/lib/format';
import { useUiStore } from '@/stores/ui-store';
import type { CatalogService, ServiceInput } from '../api';
import { useLocations, useSaveService, useServices } from '../hooks';

const whole = (min: number, max: number, message: string) => z.coerce.number<number>(message).int(message).min(min, message).max(max, message);

const schema = z
  .object({
    name: z.string().trim().min(1, 'Give the service a name').max(120, 'Use at most 120 characters'),
    description: z.string().max(2000, 'Use at most 2,000 characters'),
    mode: z.enum(['in_person', 'online', 'phone']),
    meetingDetails: z.string().max(500, 'Use at most 500 characters'),
    durations: z.array(z.object({ minutes: whole(5, 720, '5 to 720 minutes'), price: z.coerce.number<number>('Enter a price').min(0, "Can't be negative").max(99_999_999, 'Too high') })).min(1),
    defaultIndex: z.coerce.number<number>(),
    color: z.string(),
    bufferBeforeMinutes: whole(0, 240, '0 to 240 minutes'),
    bufferAfterMinutes: whole(0, 240, '0 to 240 minutes'),
    minNoticeMinutes: z.coerce.number<number>(),
    maxAdvanceDays: whole(1, 365, '1 to 365 days'),
    slotIntervalMinutes: z.coerce.number<number>(),
    requiresApproval: z.boolean(),
    allowReschedule: z.boolean(),
    maxReschedules: whole(0, 20, '0 to 20 times'),
    changeCutoffHours: z.coerce.number<number>(),
    providerIds: z.array(z.string()),
    locationIds: z.array(z.string()),
  })
  .superRefine((v, ctx) => {
    v.durations.forEach((d, i) => {
      if (v.durations.findIndex((x) => x.minutes === d.minutes) !== i) ctx.addIssue({ code: 'custom', path: ['durations', i, 'minutes'], message: 'Already listed' });
    });
    if (v.mode === 'in_person' && !v.locationIds.length) ctx.addIssue({ code: 'custom', path: ['locationIds'], message: 'Choose where this service takes place' });
  });
type Values = z.infer<typeof schema>;

const EMPTY: Values = {
  name: '', description: '', mode: 'in_person', meetingDetails: '', durations: [{ minutes: 60, price: 0 }], defaultIndex: 0, color: SERVICE_COLORS[0],
  bufferBeforeMinutes: 0, bufferAfterMinutes: 0, minNoticeMinutes: 120, maxAdvanceDays: 60, slotIntervalMinutes: 30,
  requiresApproval: false, allowReschedule: true, maxReschedules: 3, changeCutoffHours: 24, providerIds: [], locationIds: [],
};

const NOTICE: [number, string][] = [[0, 'None'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [1440, '1 day'], [2880, '2 days'], [10080, '1 week']];
const INTERVALS: [number, string][] = [[10, 'Every 10 minutes'], [15, 'Every 15 minutes'], [20, 'Every 20 minutes'], [30, 'Every 30 minutes'], [60, 'Every hour']];
const CUTOFF: [number, string][] = [[0, 'Until it starts'], [2, '2 hours before'], [12, '12 hours before'], [24, '1 day before'], [48, '2 days before'], [168, '1 week before']];

/** Keeps a value that was set elsewhere and is not in the usual list */
const withCurrent = (options: [number, string][], current: number | undefined, unit: string): [number, string][] =>
  current === undefined || options.some(([v]) => v === current) ? options : [...options, [current, `${current} ${unit}`]];

const toValues = (s: CatalogService): Values => ({
  ...s,
  description: s.description ?? '',
  meetingDetails: s.meetingDetails ?? '',
  durations: s.durations.map((d) => ({ minutes: d.minutes, price: toMajor(d.price.amount, d.price.currency) })),
  defaultIndex: Math.max(0, s.durations.findIndex((d) => d.isDefault)),
  color: SERVICE_COLORS.includes(s.color) || /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : SERVICE_COLORS[0],
});

const toInput = ({ defaultIndex, durations, ...v }: Values, currency: string, icon: ServiceInput['icon']): ServiceInput => ({
  ...v,
  icon,
  description: v.description.trim() || null,
  meetingDetails: v.mode === 'in_person' ? null : v.meetingDetails.trim() || null,
  locationIds: v.mode === 'in_person' ? v.locationIds : [],
  durations: durations.map((d, i) => ({ minutes: d.minutes, price: { amount: toMinor(d.price, currency), currency }, isDefault: i === defaultIndex })),
});

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="border-t pt-4 text-sm font-semibold sm:col-span-2">{children}</h3>;
}

export function ServiceDialog() {
  const editing = useUiStore((s) => s.serviceEditor);
  const close = useUiStore((s) => s.openServiceEditor);
  const services = useServices();
  const existing = editing && editing !== 'new' ? services.data?.find((s) => s.id === editing) : undefined;

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && close(null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{existing ? 'Edit service' : 'New service'}</DialogTitle>
          <DialogDescription>Set what customers book, how long it takes and what it costs.</DialogDescription>
        </DialogHeader>
        {(editing === 'new' || existing) && <ServiceForm key={editing} existing={existing} onDone={() => close(null)} />}
      </DialogContent>
    </Dialog>
  );
}

function ServiceForm({ existing, onDone }: { existing?: CatalogService; onDone: () => void }) {
  const session = useSession();
  const providers = useProviders();
  const locations = useLocations();
  const save = useSaveService();
  const currency = existing?.durations[0].price.currency ?? session.data?.workspace?.currency ?? 'INR';

  const { register, handleSubmit, control, setError, setValue, getFieldState, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: existing ? toValues(existing) : EMPTY });
  const lengths = useFieldArray({ control, name: 'durations' });
  const [mode, providerIds, locationIds, defaultIndex, allowReschedule] = useWatch({ control, name: ['mode', 'providerIds', 'locationIds', 'defaultIndex', 'allowReschedule'] });
  const e = formState.errors;

  // Most businesses have one location, so a new service starts everywhere
  useEffect(() => {
    if (!existing && locations.data && !getFieldState('locationIds').isDirty) setValue('locationIds', locations.data.map((l) => l.id));
  }, [existing, locations.data, getFieldState, setValue]);

  const chosen = providers.data?.filter((p) => providerIds.includes(p.id)) ?? [];
  const unreachable = mode === 'in_person' && chosen.length > 0 && locationIds.length > 0 && !chosen.some((p) => p.locationIds.some((id) => locationIds.includes(id)));
  const providerHint = !chosen.length ? 'Nobody is chosen yet, so customers cannot book this.' : unreachable ? 'Nobody chosen works at the chosen locations. Change this on the Team page.' : undefined;

  const removeLength = (i: number) => {
    lengths.remove(i);
    const current = Number(defaultIndex);
    if (i === current) setValue('defaultIndex', 0);
    else if (i < current) setValue('defaultIndex', current - 1);
  };

  const submit = handleSubmit((v) =>
    save.mutate(
      { id: existing?.id, body: toInput(v, currency, existing?.icon ?? 'star') },
      { onSuccess: onDone, onError: (err) => showServerErrors(err, ['name', 'description', 'meetingDetails', 'providerIds', 'locationIds', 'maxAdvanceDays'], setError) },
    ),
  );

  return (
    <form onSubmit={submit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
      <Field label="Name" htmlFor="sv-name" error={e.name?.message} className="sm:col-span-2">
        <Input id="sv-name" placeholder="e.g. Hair consultation" aria-invalid={!!e.name} {...register('name')} />
      </Field>
      <Field label="Description" htmlFor="sv-desc" error={e.description?.message} className="sm:col-span-2">
        <Textarea id="sv-desc" rows={2} placeholder="What customers can expect" {...register('description')} />
      </Field>

      <Field label={`Lengths and prices (${currency})`} hint={lengths.fields.length > 1 ? 'The selected length is offered first.' : undefined} className="sm:col-span-2">
        <div className="space-y-2">
          {lengths.fields.map((f, i) => {
            const error = e.durations?.[i]?.minutes?.message ?? e.durations?.[i]?.price?.message;
            return (
              <div key={f.id}>
                <div className="flex items-center gap-2">
                  {lengths.fields.length > 1 && <input type="radio" value={i} checked={Number(defaultIndex) === i} onChange={() => setValue('defaultIndex', i)} aria-label={`Offer length ${i + 1} first`} className="size-4 shrink-0 accent-primary" />}
                  <Input type="number" min={5} step={5} aria-label={`Length ${i + 1} in minutes`} aria-invalid={!!e.durations?.[i]?.minutes} className="min-w-0 flex-1" {...register(`durations.${i}.minutes`)} />
                  <span className="shrink-0 text-sm text-muted-foreground">min</span>
                  <Input type="number" min={0} step="any" aria-label={`Price ${i + 1} in ${currency}`} aria-invalid={!!e.durations?.[i]?.price} className="min-w-0 flex-1" {...register(`durations.${i}.price`)} />
                  {lengths.fields.length > 1 && (
                    <Button variant="ghost" size="icon-sm" onClick={() => removeLength(i)} aria-label={`Remove length ${i + 1}`}>
                      <X />
                    </Button>
                  )}
                </div>
                {error && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{error}</p>}
              </div>
            );
          })}
          {lengths.fields.length < 6 && (
            <Button variant="outline" size="sm" onClick={() => lengths.append({ minutes: 90, price: 0 })}>
              <Plus />
              Add a length
            </Button>
          )}
        </div>
      </Field>

      <Heading>Who and where</Heading>
      <Field label="Takes place" htmlFor="sv-mode">
        <NativeSelect id="sv-mode" {...register('mode')}>
          <option value="in_person">In person</option>
          <option value="online">Online</option>
          <option value="phone">By phone</option>
        </NativeSelect>
      </Field>
      {mode !== 'in_person' && (
        <Field label={mode === 'online' ? 'Meeting link' : 'Phone instructions'} htmlFor="sv-meet" error={e.meetingDetails?.message} hint="Sent only with a confirmed booking.">
          <Input id="sv-meet" placeholder={mode === 'online' ? 'https://meet.google.com/…' : 'e.g. We will call you'} {...register('meetingDetails')} />
        </Field>
      )}
      {mode === 'in_person' && (
        <Field label="Locations" error={e.locationIds?.message} className="sm:col-span-2">
          <Controller
            control={control}
            name="locationIds"
            render={({ field }) => <CheckboxList label="Locations" options={(locations.data ?? []).map((l) => ({ id: l.id, label: l.name }))} value={field.value} onChange={field.onChange} empty="Add a location on the Services page first." />}
          />
        </Field>
      )}
      <Field label="Providers" error={e.providerIds?.message} hint={providerHint} className="sm:col-span-2">
        <Controller
          control={control}
          name="providerIds"
          render={({ field }) => <CheckboxList label="Providers" options={(providers.data ?? []).map((p) => ({ id: p.id, label: p.name }))} value={field.value} onChange={field.onChange} empty="Add people who take bookings on the Team page first." />}
        />
      </Field>

      <Heading>Booking rules</Heading>
      <Field label="Break before / after (minutes)" error={e.bufferBeforeMinutes?.message ?? e.bufferAfterMinutes?.message}>
        <div className="flex gap-2">
          <Input type="number" min={0} aria-label="Break before" {...register('bufferBeforeMinutes')} />
          <Input type="number" min={0} aria-label="Break after" {...register('bufferAfterMinutes')} />
        </div>
      </Field>
      <Field label="Start times" htmlFor="sv-step">
        <NativeSelect id="sv-step" {...register('slotIntervalMinutes')}>
          {withCurrent(INTERVALS, existing?.slotIntervalMinutes, 'minutes').map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Minimum notice" htmlFor="sv-notice">
        <NativeSelect id="sv-notice" {...register('minNoticeMinutes')}>
          {withCurrent(NOTICE, existing?.minNoticeMinutes, 'minutes').map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Book up to (days ahead)" htmlFor="sv-ahead" error={e.maxAdvanceDays?.message}>
        <Input id="sv-ahead" type="number" min={1} max={365} {...register('maxAdvanceDays')} />
      </Field>
      {(
        [
          ['requiresApproval', 'Requires approval', 'Bookings wait until you approve them'],
          ['allowReschedule', 'Allow rescheduling', 'Customers can move their own booking'],
        ] as const
      ).map(([name, title, hint]) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
              <span>
                <span className="block font-medium">{title}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      ))}
      <Field label="Customers can cancel or change" htmlFor="sv-cutoff">
        <NativeSelect id="sv-cutoff" {...register('changeCutoffHours')}>
          {withCurrent(CUTOFF, existing?.changeCutoffHours, 'hours before').map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </NativeSelect>
      </Field>
      {allowReschedule && (
        <Field label="Reschedules allowed per booking" htmlFor="sv-moves" error={e.maxReschedules?.message}>
          <Input id="sv-moves" type="number" min={0} max={20} {...register('maxReschedules')} />
        </Field>
      )}

      <Field label="Calendar colour" className="sm:col-span-2">
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Calendar colour">
              {[...new Set([...SERVICE_COLORS, field.value])].map((c) => (
                <motion.button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={field.value === c}
                  aria-label={c}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                  transition={spring.snappy}
                  onClick={() => field.onChange(c)}
                  className="grid size-7 place-items-center rounded-full text-white ring-offset-2 ring-offset-background data-[on=true]:ring-2 data-[on=true]:ring-ring"
                  data-on={field.value === c}
                  style={{ background: c }}
                >
                  {field.value === c && <Check className="size-3.5" strokeWidth={3} />}
                </motion.button>
              ))}
            </div>
          )}
        />
      </Field>
      <DialogFooter className="pt-2 sm:col-span-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="animate-spin" />}
          Save service
        </Button>
      </DialogFooter>
    </form>
  );
}
