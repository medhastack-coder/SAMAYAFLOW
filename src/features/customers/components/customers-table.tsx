import { useState } from 'react';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState } from '@/components/query-state';
import { EmptyState } from '@/components/empty-state';
import { UserAvatar } from '@/components/user-avatar';
import { useUiStore } from '@/stores/ui-store';
import { formatDate } from '@/lib/format';
import { sourceLabel } from '../api';
import { useCustomers } from '../hooks';

const PER_PAGE = 25;
const COLS = 5;

/**
 * Customer list. The server decides which customers come back (staff only get their own).
 * Give it a `key` with the search text, so a new search starts on the first page.
 */
export function CustomersTable({ q }: { q?: string }) {
  const [page, setPage] = useState(1);
  const query = useCustomers({ q: q || undefined, page, perPage: PER_PAGE });
  const openCustomer = useUiStore((s) => s.openCustomer);
  const pages = Math.max(1, Math.ceil((query.data?.meta.total ?? 0) / PER_PAGE));

  if (query.isError) return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead className="hidden md:table-cell">Phone</TableHead>
            <TableHead>Bookings</TableHead>
            <TableHead className="hidden lg:table-cell">Source</TableHead>
            <TableHead className="hidden sm:table-cell">Added</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.isPending ? (
            Array.from({ length: 6 }, (_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={COLS}>
                  <Skeleton className="h-8" />
                </TableCell>
              </TableRow>
            ))
          ) : query.data.data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLS}>
                <EmptyState icon={SearchX}>{q ? 'No customers match.' : 'No customers yet. They appear here after their first booking.'}</EmptyState>
              </TableCell>
            </TableRow>
          ) : (
            query.data.data.map((c, i) => (
              <MotionTableRow key={c.id} index={i} onClick={() => openCustomer(c.id)} className="cursor-pointer">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <UserAvatar name={c.name} />
                    <div className="min-w-0">
                      <button type="button" className="block max-w-full truncate text-left font-medium hover:underline">
                        {c.name}
                      </button>
                      <p className="truncate text-xs text-muted-foreground">{c.email ?? c.phone}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">{c.phone}</TableCell>
                <TableCell className="tabular-nums">{c.bookingCount}</TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{sourceLabel(c.source)}</TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">{formatDate(c.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</TableCell>
              </MotionTableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t p-3 text-sm text-muted-foreground">
          <span>
            Page {page} of {pages} · {query.data?.meta.total} customers
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="icon-sm" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
