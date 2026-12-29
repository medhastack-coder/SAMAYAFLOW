import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Archive, LoaderCircle, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { QueryState } from '@/components/query-state';
import { showServerErrors } from '@/features/auth/form-errors';
import { useSession } from '@/features/auth/hooks';
import { detectedTimeZone, timeZones } from '@/lib/format';
import type { Location } from '../api';
import { useArchiveLocation, useLocations, useSaveLocation } from '../hooks';

const schema = z.object({
  name: z.string().trim().min(1, 'Give the location a name').max(120, 'Use at most 120 characters'),
  address: z.string().max(500, 'Use at most 500 characters'),
  timeZone: z.string(),
});

function LocationForm({ existing, onDone }: { existing?: Location; onDone: () => void }) {
  const session = useSession();
  const save = useSaveLocation();
  const zone = existing?.timeZone ?? session.data?.workspace?.timeZone ?? detectedTimeZone();
  const [zones] = useState(() => timeZones(zone));
  const { register, handleSubmit, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { name: existing?.name ?? '', address: existing?.address ?? '', timeZone: zone } });
  const e = formState.errors;
  const submit = handleSubmit((v) =>
    save.mutate(
      { id: existing?.id, body: { ...v, address: v.address.trim() || null } },
      { onSuccess: onDone, onError: (err) => showServerErrors(err, ['name', 'address', 'timeZone'], setError) },
    ),
  );
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Name" htmlFor="lo-name" error={e.name?.message}>
        <Input id="lo-name" placeholder="e.g. MG Road branch" aria-invalid={!!e.name} {...register('name')} />
      </Field>
      <Field label="Address" htmlFor="lo-address" error={e.address?.message} hint="Customers see this when they book.">
        <Textarea id="lo-address" rows={2} {...register('address')} />
      </Field>
      <Field label="Time zone" htmlFor="lo-zone" error={e.timeZone?.message}>
        <NativeSelect id="lo-zone" {...register('timeZone')}>
          {zones.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </NativeSelect>
      </Field>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Back
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="animate-spin" />}
          Save location
        </Button>
      </DialogFooter>
    </form>
  );
}

function LocationList({ onEdit }: { onEdit: (l: Location | 'new') => void }) {
  const query = useLocations();
  const archive = useArchiveLocation();
  const [confirm, confirmDialog] = useConfirm();
  const remove = async (l: Location) => {
    if (await confirm({ title: `Archive ${l.name}?`, description: 'Customers can no longer book here. Existing bookings are kept.', confirmLabel: 'Archive', destructive: true })) archive.mutate(l.id);
  };
  return (
    <QueryState query={query} loading={<p className="text-sm text-muted-foreground">Loading…</p>}>
      {(locations) => (
        <div className="space-y-3">
          {confirmDialog}
          <ul className="divide-y rounded-lg border">
            {locations.map((l) => (
              <li key={l.id} className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{l.address ?? 'No address yet'}</p>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => onEdit(l)} aria-label={`Edit ${l.name}`}>
                  <Pencil />
                </Button>
                {locations.length > 1 && (
                  <Button variant="ghost-destructive" size="icon-sm" disabled={archive.isPending} onClick={() => remove(l)} aria-label={`Archive ${l.name}`}>
                    <Archive />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" onClick={() => onEdit('new')}>
            <Plus />
            Add location
          </Button>
        </div>
      )}
    </QueryState>
  );
}

export function LocationsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [editing, setEditing] = useState<Location | 'new' | null>(null);
  const change = (o: boolean) => {
    if (!o) setEditing(null);
    onOpenChange(o);
  };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing === 'new' ? 'New location' : editing ? 'Edit location' : 'Locations'}</DialogTitle>
          <DialogDescription>Where in-person services take place. Choose who works where on the Team page.</DialogDescription>
        </DialogHeader>
        <div className="mt-5">{editing ? <LocationForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} /> : <LocationList onEdit={setEditing} />}</div>
      </DialogContent>
    </Dialog>
  );
}
