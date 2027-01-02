import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { normalisePhone, PHONE } from '@/lib/format';
import type { Details } from '../wizard';
import { HoldTimer } from './hold-timer';

const MAX_GUESTS = 5;
const email = z.email('Enter a valid email address').max(191);

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(120, 'This name is too long'),
  email,
  phone: z.string().transform(normalisePhone).pipe(z.string().regex(PHONE, 'Enter your number with its country code, such as +91 98765 43210')),
  notes: z.string().trim().max(1000, 'Please use at most 1,000 characters'),
  agree: z.literal(true, { error: 'Please agree before booking' }),
  marketing: z.boolean(),
});

export const DETAILS_FORM_ID = 'booking-details';

interface Props {
  business: string;
  initial: Details | null;
  expiresAt: string | null;
  /** Messages from the server, by field */
  errors?: Record<string, string>;
  onSubmit: (d: Details) => void;
}

/** Contact details. The wizard footer's submit button targets this form by id. */
export function DetailsStep({ business, initial, expiresAt, errors, onSubmit }: Props) {
  const [guests, setGuests] = useState<string[]>(initial?.guests ?? []);
  const [guest, setGuest] = useState('');
  const [guestError, setGuestError] = useState<string>();
  const { register, handleSubmit, control, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      notes: initial?.notes ?? '',
      agree: !!initial as true,
      marketing: initial?.marketing ?? false,
    },
  });
  const e = formState.errors;

  /** Returns the guests, or null when the address in the box is not valid */
  const withTypedGuest = () => {
    const typed = guest.trim().toLowerCase();
    if (!typed) return guests;
    if (!email.safeParse(typed).success) return setGuestError('Enter a valid email address'), null;
    return guests.includes(typed) ? guests : [...guests, typed];
  };
  const addGuest = () => {
    const next = withTypedGuest();
    if (!next) return;
    setGuests(next);
    setGuest('');
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Your details</h2>
          <p className="text-sm text-muted-foreground">We send your booking and a private link to your email.</p>
        </div>
        {expiresAt && <HoldTimer expiresAt={expiresAt} />}
      </div>
      <form
        id={DETAILS_FORM_ID}
        noValidate
        onSubmit={handleSubmit(({ agree: _, ...v }) => {
          // Someone who typed a guest but did not press Add still means to bring them
          const all = withTypedGuest();
          if (all) onSubmit({ ...v, guests: all });
        })}
        className="mt-6 grid gap-4 sm:grid-cols-2"
      >
        <Field label="Full name" required htmlFor="d-name" error={e.name?.message ?? errors?.name}>
          <Input id="d-name" autoComplete="name" aria-invalid={!!e.name} {...register('name')} />
        </Field>
        <Field label="Email" required htmlFor="d-email" error={e.email?.message ?? errors?.email}>
          <Input id="d-email" type="email" autoComplete="email" placeholder="name@example.com" aria-invalid={!!(e.email ?? errors?.email)} {...register('email')} />
        </Field>
        <Field label="Phone" required htmlFor="d-phone" error={e.phone?.message ?? errors?.phone}>
          <Input id="d-phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" aria-invalid={!!e.phone} {...register('phone')} />
        </Field>
        <Field label={<>Notes <span className="font-normal text-muted-foreground">(optional)</span></>} htmlFor="d-notes" error={e.notes?.message ?? errors?.notes} className="sm:col-span-2">
          <Textarea id="d-notes" rows={3} placeholder="Anything the business should know" {...register('notes')} />
        </Field>
        <Field label={<>Guests <span className="font-normal text-muted-foreground">(optional)</span></>} htmlFor="d-guest" error={guestError} hint="The business sees who is coming. Guests do not get an email." className="sm:col-span-2">
          <div className="flex gap-2">
            <Input
              id="d-guest"
              type="email"
              placeholder="guest@example.com"
              value={guest}
              disabled={guests.length >= MAX_GUESTS}
              onChange={(ev) => (setGuest(ev.target.value), setGuestError(undefined))}
              onKeyDown={(ev) => ev.key === 'Enter' && (ev.preventDefault(), addGuest())}
            />
            <Button variant="outline" className="shrink-0" onClick={addGuest} disabled={!guest.trim()}>
              <Plus />
              Add
            </Button>
          </div>
          {guests.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {guests.map((g) => (
                <Badge key={g} variant="secondary">
                  {g}
                  <button type="button" onClick={() => setGuests((x) => x.filter((y) => y !== g))} className="opacity-60 hover:opacity-100" aria-label={`Remove ${g}`}>
                    <X />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </Field>
        <Field error={e.agree?.message} className="sm:col-span-2">
          <label className="flex items-start gap-2.5 text-sm">
            <Controller control={control} name="agree" render={({ field }) => <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!e.agree} />} />
            <span>
              I agree that {business} may use these details for my booking and contact me about it. <span className="text-destructive">*</span>
            </span>
          </label>
        </Field>
        <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
          <Controller control={control} name="marketing" render={({ field }) => <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />} />
          Email me news and offers from {business}
        </label>
      </form>
    </div>
  );
}
