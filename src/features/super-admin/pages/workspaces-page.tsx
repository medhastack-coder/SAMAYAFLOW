import { useState } from 'react';
import { Ban, LogIn, MoreHorizontal, RotateCcw, SearchX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/misc';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { ErrorState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate } from '@/lib/format';
import type { Tenant } from '../api';
import { useImpersonate, useSetTenantStatus, useTenants } from '../hooks';

export default function WorkspacesPage() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 250);
  const query = useTenants(debouncedQ);
  const setStatus = useSetTenantStatus();
  const impersonate = useImpersonate();
  const [confirm, confirmDialog] = useConfirm();

  const suspend = async (w: Tenant) => {
    const ok = await confirm({ title: `Suspend ${w.name}?`, description: 'Their booking page goes offline and members are signed out. Data is kept.', confirmLabel: 'Suspend', destructive: true });
    if (ok) setStatus.mutate({ id: w.id, status: 'suspended' });
  };
  const supportLogin = async (w: Tenant) => {
    const ok = await confirm({ title: `Open a support session for ${w.name}?`, description: 'You will see the workspace as its owner. The owner is notified and the session is audited.', confirmLabel: 'Start session' });
    if (ok) impersonate.mutate(w.id);
  };

  return (
    <>
      <PageHeader title="Workspaces" description="Tenants, plans and account status." />
      <SearchInput className="mb-4 w-full sm:w-72" placeholder="Search name or owner…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search workspaces" />
      <Card className="overflow-hidden">
        {query.isError ? (
          <ErrorState className="m-4" message={query.error.message} onRetry={() => query.refetch()} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Workspace</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="hidden text-right md:table-cell">Members</TableHead>
                <TableHead className="hidden text-right md:table-cell">Bookings</TableHead>
                <TableHead className="hidden lg:table-cell">Created</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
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
              ) : query.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState icon={SearchX}>No workspaces match.</EmptyState>
                  </TableCell>
                </TableRow>
              ) : (
                query.data.map((w, i) => (
                  <MotionTableRow key={w.id} index={i} style={{ opacity: query.isPlaceholderData ? 0.6 : 1 }}>
                    <TableCell>
                      <p className="font-medium">{w.name}</p>
                      <p className="text-xs text-muted-foreground">{w.owner}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={w.plan === 'Starter' ? 'secondary' : 'outline'}>{w.plan}</Badge>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{w.members}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{w.bookings.toLocaleString()}</TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">{formatDate(w.created, { month: 'short', day: 'numeric', year: 'numeric' })}</TableCell>
                    <TableCell>
                      <StatusBadge status={w.status} />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${w.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => supportLogin(w)}>
                            <LogIn />
                            Support session
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {w.status === 'suspended' ? (
                            <DropdownMenuItem onSelect={() => setStatus.mutate({ id: w.id, status: 'active' })}>
                              <RotateCcw />
                              Reactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem className="text-destructive data-[highlighted]:text-destructive [&_svg]:text-destructive" onSelect={() => suspend(w)}>
                              <Ban />
                              Suspend
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </MotionTableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>
      {confirmDialog}
    </>
  );
}
