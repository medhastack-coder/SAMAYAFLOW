import { useState } from 'react';
import { motion } from 'motion/react';
import { CalendarPlus, Mail, MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/misc';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/dialog';
import { ErrorState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/user-avatar';
import { useSession } from '@/features/auth/hooks';
import { useBookings } from '@/features/bookings/hooks';
import { formatDate } from '@/lib/format';
import { fadeUp, stagger } from '@/design-system/motion';
import { P } from '@/modules/permissions';
import { useUiStore } from '@/stores/ui-store';
import { sourceLabel, type CustomerRecord } from '../api';
import { useAnonymiseCustomer, useCustomer } from '../hooks';
import { CustomerDialog } from './customer-dialog';

function History({ customerId }: { customerId: string }) {
  const openBooking = useUiStore((s) => s.openBooking);
  const query = useBookings({ tab: 'all', customerId, perPage: 20, newestFirst: true });
  if (query.isPending) return <Skeleton className="h-16" />;
  if (query.isError) return <p className="text-sm text-muted-foreground">{query.error.message}</p>;
  return (
    <div className="space-y-2">
      {query.data.data.length === 0 && <p className="text-sm text-muted-foreground">No bookings to show yet</p>}
      {query.data.data.map((b) => (
        <button key={b.id} onClick={() => openBooking(b.id)} className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/60">
          <span className="h-8 w-1 rounded-full" style={{ background: b.service.color }} />
          <div className="flex-1">
            <p className="text-sm font-medium">{b.service.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatDate(b.startAt, { month: 'short', day: 'numeric', year: 'numeric' })} · {b.provider.name}
            </p>
          </div>
          <StatusBadge status={b.status} />
        </button>
      ))}
    </div>
  );
}

function Details({ c, onDeleted }: { c: CustomerRecord; onDeleted: () => void }) {
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const permissions = useSession().data?.permissions ?? [];
  const canManage = permissions.includes(P.customersManage);
  const [editing, setEditing] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const anonymise = useAnonymiseCustomer();

  const erase = async () => {
    const ok = await confirm({
      title: `Delete ${c.name}'s details?`,
      description: 'This removes their name, email, phone and notes for good. Past bookings stay in your records without them. You cannot undo this.',
      confirmLabel: 'Delete details',
      destructive: true,
    });
    if (ok) anonymise.mutate(c.id, { onSuccess: onDeleted });
  };

  return (
    <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
      {confirmDialog}
      <motion.div variants={fadeUp} className="flex items-center gap-4">
        <UserAvatar name={c.name} className="size-14 text-lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{c.name}</p>
          <p className="truncate text-sm text-muted-foreground">{c.email ?? 'No email'}</p>
          <p className="text-sm text-muted-foreground">{c.phone ?? 'No phone'}</p>
        </div>
      </motion.div>
      <motion.div variants={fadeUp} className="mt-3">
        <Badge variant="outline">{sourceLabel(c.source)}</Badge>
      </motion.div>
      <motion.div variants={fadeUp} className="mt-4 flex gap-2">
        {c.email && (
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <a href={`mailto:${c.email}`}>
              <Mail />
              Email
            </a>
          </Button>
        )}
        {c.phone && (
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              WhatsApp
            </a>
          </Button>
        )}
        {permissions.includes(P.bookingsManage) && (
          <Button size="sm" className="flex-1" onClick={() => setNewBookingOpen(true, c)}>
            <CalendarPlus />
            Book
          </Button>
        )}
      </motion.div>
      <motion.div variants={fadeUp} className="mt-6 grid grid-cols-2 gap-2 text-center">
        {[
          [c.bookingCount, 'Bookings'],
          [formatDate(c.createdAt, { month: 'short', year: 'numeric' }), 'Customer since'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-lg border p-3">
            <p className="font-semibold">{v}</p>
            <p className="text-xs text-muted-foreground">{l}</p>
          </div>
        ))}
      </motion.div>
      <motion.section variants={fadeUp}>
        <h4 className="mb-2 mt-6 text-sm font-medium">Booking history</h4>
        <History customerId={c.id} />
      </motion.section>
      {canManage && (
        <motion.div variants={fadeUp} className="mt-6 flex gap-2 border-t pt-4">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil />
            Edit
          </Button>
          <Button variant="ghost-destructive" size="sm" disabled={anonymise.isPending} onClick={() => void erase()}>
            <Trash2 />
            Delete personal details
          </Button>
        </motion.div>
      )}
      <CustomerDialog customer={c} open={editing} onClose={() => setEditing(false)} />
    </motion.div>
  );
}

export function CustomerSheet() {
  const id = useUiStore((s) => s.customerId);
  const openCustomer = useUiStore((s) => s.openCustomer);
  const query = useCustomer(id);

  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && openCustomer(null)}>
      <SheetContent>
        <div className="p-6 pb-4">
          <SheetTitle>Customer</SheetTitle>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {query.isPending && (
            <div className="space-y-3">
              <Skeleton className="h-14 w-64" />
              <Skeleton className="h-20" />
              <Skeleton className="h-40" />
            </div>
          )}
          {query.isError && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}
          {query.data && <Details key={query.data.id} c={query.data} onDeleted={() => openCustomer(null)} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
