import { useForm } from 'react-hook-form';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { formatMoney } from '@/lib/format';
import { customerName, PAYMENT_METHODS as METHODS, type Booking } from '../api';
import { useRecordPayment } from '../hooks';

function PaymentForm({ b, onDone }: { b: Booking; onDone: () => void }) {
  const record = useRecordPayment();
  const { register, handleSubmit } = useForm({ defaultValues: { method: 'cash' as keyof typeof METHODS, reference: '' } });
  const submit = handleSubmit((v) => record.mutate({ id: b.id, received: true, method: v.method, reference: v.reference.trim() || null }, { onSuccess: onDone }));
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4">
      <Field label="Paid by" htmlFor="pay-method">
        <NativeSelect id="pay-method" {...register('method')}>
          {Object.entries(METHODS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Reference" htmlFor="pay-ref" hint="Optional, such as a receipt number.">
        <Input id="pay-ref" maxLength={120} {...register('reference')} />
      </Field>
      <DialogFooter className="pt-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={record.isPending}>
          {record.isPending && <LoaderCircle className="animate-spin" />}
          Record payment
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Notes money already received at the venue. It does not charge anyone. */
export function PaymentDialog({ booking: b, open, onClose }: { booking: Booking; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{formatMoney(b.price)} received?</DialogTitle>
          <DialogDescription>Record what {customerName(b)} paid you. You can undo it today.</DialogDescription>
        </DialogHeader>
        <PaymentForm b={b} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}
