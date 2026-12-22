import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Plus, Upload, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import type { Details } from '../wizard';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.email('Enter a valid email'),
  phone: z.string().regex(/^[0-9+\-\s()]{7,}$/, 'Enter a valid phone number'),
  firstVisit: z.string(),
  focus: z.array(z.string()),
  notes: z.string(),
  consent: z.literal(true, { error: 'Please accept the cancellation policy' }),
  whatsapp: z.boolean(),
});
type Values = z.infer<typeof schema>;

const FOCUS = ['Neck & shoulders', 'Lower back', 'Legs', 'Stress relief'];
const MAX_FILE = 5 * 1024 * 1024;

export const DETAILS_FORM_ID = 'booking-details';

/** Contact details. The wizard footer's submit button targets this form by id. */
export function DetailsStep({ initial, onSubmit }: { initial: Details | null; onSubmit: (d: Details) => void }) {
  const [guests, setGuests] = useState<string[]>(initial?.guests ?? []);
  const [guest, setGuest] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { register, handleSubmit, control, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      firstVisit: initial?.firstVisit ?? 'Yes, first visit',
      focus: initial?.focus ?? [],
      notes: initial?.notes ?? '',
      consent: (initial ? true : false) as true,
      whatsapp: initial?.whatsapp ?? true,
    },
  });
  const e = formState.errors;

  const addGuest = () => {
    const v = guest.trim();
    if (!z.email().safeParse(v).success) return toast.error('Enter a valid guest email');
    if (guests.length >= 3) return toast.warning('You can add up to 3 guests');
    setGuests((g) => [...g, v]);
    setGuest('');
  };

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_FILE) return toast.error('That file is larger than 5 MB');
    setFile(f);
  };

  return (
    <div>
      <h2 className="text-lg font-semibold">Your details</h2>
      <p className="text-sm text-muted-foreground">We'll use these for your confirmation and reminders.</p>
      <form
        id={DETAILS_FORM_ID}
        noValidate
        onSubmit={handleSubmit(({ consent: _c, ...v }) => onSubmit({ ...v, guests, fileName: file?.name }), () => toast.error('Please complete the required fields'))}
        className="mt-6 grid gap-4 sm:grid-cols-2"
      >
        <Field label="Full name" required htmlFor="d-name" error={e.name?.message}>
          <Input id="d-name" placeholder="Jordan Lee" autoComplete="name" aria-invalid={!!e.name} {...register('name')} />
        </Field>
        <Field label="Email" required htmlFor="d-email" error={e.email?.message}>
          <Input id="d-email" type="email" placeholder="jordan@email.com" autoComplete="email" aria-invalid={!!e.email} {...register('email')} />
        </Field>
        <Field label="Phone" required htmlFor="d-phone" error={e.phone?.message}>
          <Input id="d-phone" type="tel" placeholder="+1 415 555 0134" autoComplete="tel" aria-invalid={!!e.phone} {...register('phone')} />
        </Field>
        <Field label="First visit?" htmlFor="d-first">
          <NativeSelect id="d-first" {...register('firstVisit')}>
            <option>Yes, first visit</option>
            <option>No, returning client</option>
          </NativeSelect>
        </Field>
        <Field label="Focus areas" className="sm:col-span-2">
          <Controller
            control={control}
            name="focus"
            render={({ field }) => (
              <div className="flex flex-wrap gap-4 text-sm">
                {FOCUS.map((f) => (
                  <label key={f} className="flex items-center gap-2">
                    <Checkbox checked={field.value.includes(f)} onCheckedChange={(c) => field.onChange(c ? [...field.value, f] : field.value.filter((x) => x !== f))} />
                    {f}
                  </label>
                ))}
              </div>
            )}
          />
        </Field>
        <Field label="Notes" htmlFor="d-notes" className="sm:col-span-2">
          <Textarea id="d-notes" rows={3} placeholder="Injuries, preferences, accessibility needs…" {...register('notes')} />
        </Field>
        <Field label={<>Add guests <span className="font-normal text-muted-foreground">(optional, up to 3)</span></>} htmlFor="d-guest" className="sm:col-span-2">
          <div className="flex gap-2">
            <Input id="d-guest" type="email" placeholder="guest@email.com" value={guest} onChange={(ev) => setGuest(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && (ev.preventDefault(), addGuest())} />
            <Button variant="outline" className="shrink-0" onClick={addGuest}>
              <Plus />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {guests.map((g) => (
                <motion.span key={g} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  <Badge variant="secondary">
                    {g}
                    <button type="button" onClick={() => setGuests((x) => x.filter((y) => y !== g))} className="opacity-60 hover:opacity-100" aria-label={`Remove ${g}`}>
                      <X />
                    </button>
                  </Badge>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </Field>
        <Field label={<>Attachment <span className="font-normal text-muted-foreground">(PDF/JPG/PNG, max 5 MB)</span></>} className="sm:col-span-2">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed py-6 transition-colors hover:bg-accent/50">
            <Upload className="size-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {file ? (
                <>
                  <span className="font-medium text-foreground">{file.name}</span> · {(file.size / 1024).toFixed(0)} KB
                </>
              ) : (
                'Click to upload a file'
              )}
            </span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(ev) => pickFile(ev.target.files?.[0])} />
          </label>
        </Field>
        <Field error={e.consent?.message} className="sm:col-span-2">
          <label className="flex items-start gap-2.5 text-sm">
            <Controller control={control} name="consent" render={({ field }) => <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!e.consent} />} />
            <span>
              I agree to the cancellation policy and to receiving appointment reminders by email or SMS. <span className="text-destructive">*</span>
            </span>
          </label>
        </Field>
        <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
          <Controller control={control} name="whatsapp" render={({ field }) => <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />} />
          Send me WhatsApp reminders
        </label>
      </form>
    </div>
  );
}
