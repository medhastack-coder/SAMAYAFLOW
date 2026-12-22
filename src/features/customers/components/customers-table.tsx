import { SearchX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState } from '@/components/query-state';
import { EmptyState } from '@/components/empty-state';
import { UserAvatar } from '@/components/user-avatar';
import { useUiStore } from '@/stores/ui-store';
import { money } from '@/lib/format';
import { useCustomers } from '../hooks';

/** Customer list. The server decides which customers come back (staff only get their own). */
export function CustomersTable({ q, tag, showSpend = true }: { q?: string; tag?: string; showSpend?: boolean }) {
  const query = useCustomers({ q: q || undefined, tag: tag || undefined });
  const openCustomer = useUiStore((s) => s.openCustomer);
  const cols = showSpend ? 6 : 4;

  return (
    <Card className="overflow-hidden">
      {query.isError ? (
        <ErrorState className="m-4" message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Phone</TableHead>
              <TableHead>Visits</TableHead>
              {showSpend && <TableHead className="hidden sm:table-cell">Spent</TableHead>}
              {showSpend && <TableHead className="hidden lg:table-cell">Source</TableHead>}
              <TableHead className="hidden sm:table-cell">Tags</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isPending ? (
              Array.from({ length: 6 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={cols}>
                    <Skeleton className="h-8" />
                  </TableCell>
                </TableRow>
              ))
            ) : query.data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={cols}>
                  <EmptyState icon={SearchX}>No customers match.</EmptyState>
                </TableCell>
              </TableRow>
            ) : (
              query.data.map((c, i) => (
                <MotionTableRow key={c.id} index={i} onClick={() => openCustomer(c.id)} className="cursor-pointer">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserAvatar name={c.name} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{c.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{c.phone}</TableCell>
                  <TableCell className="tabular-nums">{c.visits}</TableCell>
                  {showSpend && <TableCell className="hidden tabular-nums sm:table-cell">{money(c.spent)}</TableCell>}
                  {showSpend && <TableCell className="hidden text-muted-foreground lg:table-cell">{c.source}</TableCell>}
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <Badge key={t} variant="secondary">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                </MotionTableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
