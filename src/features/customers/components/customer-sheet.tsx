import { motion } from 'motion/react';
import { toast } from 'sonner';
import { CalendarPlus, Mail, MessageCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Progress, Skeleton } from '@/components/ui/misc';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/dialog';
import { ErrorState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { UserAvatar } from '@/components/user-avatar';
import { useSession } from '@/features/auth/hooks';
import { formatDate, money } from '@/lib/format';
import { fadeUp, stagger } from '@/design-system/motion';
import { P } from '@/modules/permissions';
import { useUiStore } from '@/stores/ui-store';
import { useCustomer } from '../hooks';

export function CustomerSheet() {
  const id = useUiStore((s) => s.customerId);
  const openCustomer = useUiStore((s) => s.openCustomer);
  const openBooking = useUiStore((s) => s.openBooking);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const { data: session } = useSession();
  const canBook = !!session?.permissions.includes(P.bookingsManage);
  const query = useCustomer(id);
  const d = query.data;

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
          {d && (
            <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
              <motion.div variants={fadeUp} className="flex items-center gap-4">
                <UserAvatar name={d.customer.name} className="size-14 text-lg" />
                <div>
                  <p className="text-lg font-semibold">{d.customer.name}</p>
                  <p className="text-sm text-muted-foreground">{d.customer.email}</p>
                  <p className="text-sm text-muted-foreground">{d.customer.phone}</p>
                </div>
              </motion.div>
              <motion.div variants={fadeUp} className="mt-3 flex flex-wrap gap-1.5">
                {d.customer.tags.map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
                <Badge variant="outline">{d.customer.source}</Badge>
              </motion.div>
              <motion.div variants={fadeUp} className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => toast.info(`Email to ${d.customer.name} opened`)}>
                  <Mail />
                  Email
                </Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => toast.info('WhatsApp chat opened')}>
                  <MessageCircle />
                  WhatsApp
                </Button>
                {canBook && (
                  <Button size="sm" className="flex-1" onClick={() => setNewBookingOpen(true)}>
                    <CalendarPlus />
                    Book
                  </Button>
                )}
              </motion.div>
              <motion.div variants={fadeUp} className="mt-6 grid grid-cols-3 gap-2 text-center">
                {[
                  [d.customer.visits, 'Visits'],
                  [money(d.customer.spent), 'Spent'],
                  [formatDate(d.customer.since, { month: 'short', year: 'numeric' }), 'Customer since'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-lg border p-3">
                    <p className="font-semibold">{v}</p>
                    <p className="text-xs text-muted-foreground">{l}</p>
                  </div>
                ))}
              </motion.div>
              <motion.section variants={fadeUp}>
                <h4 className="mb-2 mt-6 text-sm font-medium">Package balance</h4>
                <div className="rounded-lg border p-4">
                  <div className="flex justify-between text-sm">
                    <span>{d.package.name}</span>
                    <span className="text-muted-foreground">
                      {d.package.left} of {d.package.total} left
                    </span>
                  </div>
                  <Progress value={(d.package.left / d.package.total) * 100} className="mt-2" />
                  <p className="mt-2 text-xs text-muted-foreground">Expires {d.package.expires}</p>
                </div>
              </motion.section>
              <motion.section variants={fadeUp}>
                <h4 className="mb-2 mt-6 text-sm font-medium">Booking history</h4>
                <div className="space-y-2">
                  {d.history.length === 0 && <p className="text-sm text-muted-foreground">No bookings yet</p>}
                  {d.history.map((b) => (
                    <button key={b.id} onClick={() => openBooking(b.id)} className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/60">
                      <span className="h-8 w-1 rounded-full" style={{ background: b.service.color }} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{b.service.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(b.start, { month: 'short', day: 'numeric', year: 'numeric' })} · {b.provider.name}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </button>
                  ))}
                </div>
              </motion.section>
              <motion.section variants={fadeUp}>
                <h4 className="mb-2 mt-6 text-sm font-medium">Notes</h4>
                <Textarea rows={3} placeholder="Add a private note…" />
              </motion.section>
            </motion.div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
