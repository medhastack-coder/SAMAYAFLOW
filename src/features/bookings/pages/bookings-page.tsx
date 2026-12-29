import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Plus, SearchX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/misc';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/page-header';
import { ErrorState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { UserAvatar } from '@/components/user-avatar';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUiStore } from '@/stores/ui-store';
import { useCan } from '@/modules/use-modules';
import { P } from '@/modules/permissions';
import { formatDate, formatTime } from '@/lib/format';
import { BOOKING_TABS, customerName, type BookingTab } from '../api';
import { useBookings, useSetBookingStatus } from '../hooks';
import { PaymentBadge, ServiceDot } from '../components/booking-badges';

const PER_PAGE = 10;

export default function BookingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as BookingTab | null) ?? 'upcoming';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [q, setQ] = useState(params.get('q') ?? '');
  const debouncedQ = useDebouncedValue(q.trim(), 250);
  const query = useBookings({ tab, q: debouncedQ || undefined, page, perPage: PER_PAGE });
  const setStatus = useSetBookingStatus();
  const openBooking = useUiStore((s) => s.openBooking);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const canManage = useCan(P.bookingsManage);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true });
  };

  const total = query.data?.meta.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Approve, move and follow up on every appointment."
        actions={
          canManage && (
            <Button onClick={() => setNewBookingOpen(true)}>
              <Plus />
              New booking
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto">
          <Tabs
            aria-label="Booking status"
            value={tab}
            onValueChange={(t) => update({ tab: t, page: null })}
            items={BOOKING_TABS.map(([value, label]) => ({ value, label, count: query.data?.meta.counts[value] }))}
          />
        </div>
        <SearchInput
          className="w-full sm:w-64"
          placeholder="Search customer, service, code…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            update({ q: e.target.value || null, page: null });
          }}
          aria-label="Search bookings"
        />
      </div>
      <Card className="overflow-hidden">
        {query.isError ? (
          <ErrorState className="m-4" message={query.error.message} onRetry={() => query.refetch()} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Service</TableHead>
                <TableHead className="hidden md:table-cell">Provider</TableHead>
                <TableHead>When</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Payment</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending ? (
                Array.from({ length: 6 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <Skeleton className="h-8" />
                    </TableCell>
                  </TableRow>
                ))
              ) : query.data.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState icon={SearchX}>No bookings match.</EmptyState>
                  </TableCell>
                </TableRow>
              ) : (
                <AnimatePresence initial={false}>
                  {query.data.data.map((b, i) => (
                    <MotionTableRow key={b.id} index={i} onClick={() => openBooking(b.id)} className="cursor-pointer" style={{ opacity: query.isPlaceholderData ? 0.6 : 1 }}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <UserAvatar name={customerName(b)} />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{customerName(b)}</p>
                            <p className="truncate text-xs text-muted-foreground">{b.reference}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <ServiceDot color={b.service.color} />
                          <span className="truncate">{b.service.name}</span>
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{b.provider.name}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p>{formatDate(b.startAt, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(b.startAt)}</p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={b.status} />
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <PaymentBadge booking={b} />
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {b.allowedActions.includes('approve') && (
                          <div className="flex justify-end gap-1">
                            <Button size="icon-sm" variant="outline" aria-label={`Approve ${b.reference}`} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: 'confirmed' })}>
                              <Check />
                            </Button>
                            <Button size="icon-sm" variant="ghost-destructive" aria-label={`Reject ${b.reference}`} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: 'rejected' })}>
                              <X />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </MotionTableRow>
                  ))}
                </AnimatePresence>
              )}
            </TableBody>
          </Table>
        )}
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
          <span>
            {total === 0 ? 'No results' : `${(page - 1) * PER_PAGE + 1}–${Math.min(total, page * PER_PAGE)} of ${total}`}
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="icon-sm" disabled={page === 1} onClick={() => update({ page: page > 2 ? String(page - 1) : null })} aria-label="Previous page">
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} aria-label="Next page">
              <ChevronRight />
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}
