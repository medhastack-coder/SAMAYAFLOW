import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { Check, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { SERVICE_COLORS, spring } from '@/design-system';
import { useUiStore } from '@/stores/ui-store';
import { useSaveService, useServices } from '../hooks';

const schema = z.object({
  name: z.string().trim().min(2, 'Give the service a name'),
  description: z.string(),
  duration: z.coerce.number<number>().int().min(5, 'At least 5 minutes'),
  price: z.coerce.number<number>().min(0, "Price can't be negative"),
  type: z.enum(['one', 'group']),
  location: z.string(),
  color: z.string(),
  bufferBefore: z.coerce.number<number>().min(0),
  bufferAfter: z.coerce.number<number>().min(0),
  minNoticeHours: z.coerce.number<number>(),
  requiresApproval: z.boolean(),
  allowReschedule: z.boolean(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = { name: '', description: '', duration: 60, price: 80, type: 'one', location: 'In-person · Studio', color: SERVICE_COLORS[0], bufferBefore: 0, bufferAfter: 10, minNoticeHours: 2, requiresApproval: false, allowReschedule: true };
const LOCATIONS = ['In-person · Studio', 'Studio A', 'Google Meet', 'Zoom', 'Phone call', 'Customer chooses'];

export function ServiceDialog() {
  const editing = useUiStore((s) => s.serviceEditor);
  const close = useUiStore((s) => s.openServiceEditor);
  const services = useServices();
  const save = useSaveService();
  const existing = editing && editing !== 'new' ? services.data?.find((s) => s.id === editing) : undefined;
  const { register, handleSubmit, control, reset, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  useEffect(() => {
    if (!editing) return;
    reset(existing ? { ...EMPTY, ...existing, location: LOCATIONS.includes(existing.location) ? existing.location : LOCATIONS[0] } : EMPTY);
  }, [editing, existing, reset]);

  const submit = handleSubmit((v) => save.mutate({ ...v, id: existing?.id }, { onSuccess: () => close(null) }));
  const e = formState.errors;

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && close(null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{existing ? 'Edit service' : 'New service'}</DialogTitle>
          <DialogDescription>Set what customers book, how long it takes and what it costs.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="sv-name" error={e.name?.message} className="sm:col-span-2">
            <Input id="sv-name" placeholder="e.g. Hot Stone Massage" aria-invalid={!!e.name} {...register('name')} />
          </Field>
          <Field label="Description" htmlFor="sv-desc" className="sm:col-span-2">
            <Textarea id="sv-desc" rows={2} placeholder="What customers can expect" {...register('description')} />
          </Field>
          <Field label="Duration (minutes)" htmlFor="sv-dur" error={e.duration?.message}>
            <Input id="sv-dur" type="number" min={5} step={5} {...register('duration')} />
          </Field>
          <Field label="Price (USD)" htmlFor="sv-price" error={e.price?.message}>
            <Input id="sv-price" type="number" min={0} {...register('price')} />
          </Field>
          <Field label="Type" htmlFor="sv-type">
            <NativeSelect id="sv-type" {...register('type')}>
              <option value="one">One-to-one</option>
              <option value="group">Group (seats)</option>
            </NativeSelect>
          </Field>
          <Field label="Location" htmlFor="sv-loc">
            <NativeSelect id="sv-loc" {...register('location')}>
              {LOCATIONS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Buffer before / after (min)">
            <div className="flex gap-2">
              <Input type="number" min={0} aria-label="Buffer before" {...register('bufferBefore')} />
              <Input type="number" min={0} aria-label="Buffer after" {...register('bufferAfter')} />
            </div>
          </Field>
          <Field label="Minimum notice" htmlFor="sv-notice">
            <NativeSelect id="sv-notice" {...register('minNoticeHours')}>
              <option value={1}>1 hour</option>
              <option value={2}>2 hours</option>
              <option value={24}>24 hours</option>
              <option value={48}>48 hours</option>
            </NativeSelect>
          </Field>
          <Field label="Calendar colour" className="sm:col-span-2">
            <Controller
              control={control}
              name="color"
              render={({ field }) => (
                <div className="flex gap-2" role="radiogroup" aria-label="Calendar colour">
                  {SERVICE_COLORS.map((c) => (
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
          {(
            [
              ['requiresApproval', 'Requires approval', 'Bookings stay pending until approved'],
              ['allowReschedule', 'Allow rescheduling', 'Up to 24h before the start'],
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
          <DialogFooter className="pt-2 sm:col-span-2">
            <Button variant="outline" onClick={() => close(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <LoaderCircle className="animate-spin" />}
              Save service
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
