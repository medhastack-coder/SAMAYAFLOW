import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CalendarCheck, User } from 'lucide-react';
import { VisuallyHidden } from 'radix-ui';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { customerName } from '@/features/bookings/api';
import { useBookings } from '@/features/bookings/hooks';
import { useCustomers } from '@/features/customers/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate } from '@/lib/format';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { useUiStore } from '@/stores/ui-store';

/** Ctrl+K palette: jump to a page, a customer or a booking. */
export function CommandPalette({ modules }: { modules: ModuleDefinition[] }) {
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  const openBooking = useUiStore((s) => s.openBooking);
  const openCustomer = useUiStore((s) => s.openCustomer);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const term = useDebouncedValue(q.trim());

  const customers = useCustomers({ q: term, perPage: 4 }, open && term.length > 1);
  const bookings = useBookings({ tab: 'all', q: term, perPage: 4 }, open && term.length > 1);
  const pages = modules.filter((m) => m.label.toLowerCase().includes(q.toLowerCase()));

  const run = (fn: () => void) => {
    setOpen(false);
    setQ('');
    fn();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (setOpen(o), o || setQ(''))}>
      <DialogContent position="top" hideClose className="max-w-xl overflow-hidden p-0">
        <VisuallyHidden.Root>
          <DialogTitle>Search</DialogTitle>
        </VisuallyHidden.Root>
        <Command shouldFilter={false}>
          <CommandInput value={q} onValueChange={setQ} placeholder="Type a command or search…" />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            {pages.length > 0 && (
              <CommandGroup heading="Pages">
                {pages.map((m) => (
                  <CommandItem key={m.id} value={`page-${m.id}`} onSelect={() => run(() => navigate(modulePath(m)))}>
                    <m.icon />
                    {m.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {term.length > 1 && !!customers.data?.data.length && (
              <CommandGroup heading="Customers">
                {customers.data.data.map((c) => (
                  <CommandItem key={c.id} value={`customer-${c.id}`} onSelect={() => run(() => openCustomer(c.id))}>
                    <User />
                    {c.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {term.length > 1 && !!bookings.data?.data.length && (
              <CommandGroup heading="Bookings">
                {bookings.data.data.map((b) => (
                  <CommandItem key={b.id} value={`booking-${b.id}`} onSelect={() => run(() => openBooking(b.id))}>
                    <CalendarCheck />
                    <span className="flex-1">
                      {customerName(b)} · {b.service.name}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDate(b.startAt)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
