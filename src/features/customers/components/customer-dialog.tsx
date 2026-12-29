import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { showServerErrors } from '@/features/auth/form-errors';
import { normalisePhone, PHONE } from '@/lib/format';
import type { CustomerRecord } from '../api';
import { useSaveCustomer } from '../hooks';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Use at most 120 characters'),
  email: z.union([z.literal(''), z.email('Enter a valid email')]),
  phone: z.string().transform(normalisePhone).refine((v) => v === '' || PHONE.test(v), 'Enter a valid phone number, with the country code'),
});

function CustomerForm({ customer, onDone }: { customer?: CustomerRecord; onDone: () => void }) {
  const save = useSaveCustomer();
  const { register, handleSubmit, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { name: customer?.name ?? '', email: customer?.email ?? '', phone: customer?.phone ?? '' } });
  const e = formState.errors;
  const submit = handleSubmit((v) =>
    save.mutate(
      { id: customer?.id, body: { name: v.name, email: v.email || null, phone: v.phone || null } },
      { onSuccess: onDone, onError: (err) => showServerErrors(err, ['name', 'email', 'phone'], setError) },
    ),
  );
  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4">
      <Field label="Name" htmlFor="cu-name" error={e.name?.message}>
        <Input id="cu-name" aria-invalid={!!e.name} {...register('name')} />
      </Field>
      <Field label="Email" htmlFor="cu-email" error={e.email?.message}>
        <Input id="cu-email" type="email" aria-invalid={!!e.email} {...register('email')} />
      </Field>
      <Field label="Phone" htmlFor="cu-phone" error={e.phone?.message}>
        <Input id="cu-phone" type="tel" placeholder="98765 43210" aria-invalid={!!e.phone} {...register('phone')} />
      </Field>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="animate-spin" />}
          Save customer
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CustomerDialog({ customer, open, onClose }: { customer?: CustomerRecord; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{customer ? 'Edit customer' : 'Add a customer'}</DialogTitle>
          <DialogDescription>{customer ? 'Bookings already made keep their history.' : 'Customers who book online are added for you.'}</DialogDescription>
        </DialogHeader>
        <CustomerForm customer={customer} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}
