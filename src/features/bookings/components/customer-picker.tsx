import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/user-avatar';
import { useCustomers } from '@/features/customers/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

export interface PickedCustomer {
  id: string;
  name: string;
}

interface Props {
  picked: PickedCustomer | null;
  onPick: (customer: PickedCustomer | null) => void;
  name: string;
  onName: (name: string) => void;
  error?: string;
}

/** Finds an existing customer while typing. Leaving the list alone means the name is a new customer. */
export function CustomerPicker({ picked, onPick, name, onName, error }: Props) {
  const term = useDebouncedValue(name.trim());
  const found = useCustomers({ q: term, perPage: 5 }, !picked && term.length > 1);
  const matches = !picked && term.length > 1 ? (found.data?.data ?? []) : [];

  if (picked)
    return (
      <Field label="Customer" error={error}>
        <div className="flex items-center gap-3 rounded-lg border p-2 pl-3">
          <UserAvatar name={picked.name} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{picked.name}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => onPick(null)} aria-label="Choose another customer">
            <X />
          </Button>
        </div>
      </Field>
    );
  return (
    <Field label="Customer" htmlFor="nb-customer" error={error}>
      <Input id="nb-customer" autoComplete="off" placeholder="Search, or type a new name" value={name} onChange={(e) => onName(e.target.value)} aria-invalid={!!error} />
      {matches.length > 0 && (
        <ul className="divide-y rounded-lg border" aria-label="Matching customers">
          {matches.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onPick({ id: c.id, name: c.name })} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-accent">
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <span className="truncate text-xs text-muted-foreground">{c.email ?? c.phone}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
