import { useSearchParams } from 'react-router';
import { AlertTriangle, DollarSign, Repeat, RotateCcw, Undo2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/misc';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { formatDate, money } from '@/lib/format';
import type { Transaction } from '@/types/domain';
import { usePackages, usePaymentsSummary, useRefund, useSubscriptions, useTransactions } from '../hooks';

type Filter = 'all' | Transaction['status'];

function Transactions() {
  const [params, setParams] = useSearchParams();
  const filter = (params.get('status') as Filter | null) ?? 'all';
  const query = useTransactions(filter === 'all' ? undefined : filter);
  const refund = useRefund();
  const [confirm, confirmDialog] = useConfirm();

  return (
    <Card className="overflow-hidden">
      <CardHeaderRow
        title="Transactions"
        action={
          <Tabs
            size="sm"
            aria-label="Transaction status"
            value={filter}
            onValueChange={(v) => setParams(v === 'all' ? {} : { status: v }, { replace: true })}
            items={(['all', 'succeeded', 'refunded', 'failed'] as const).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))}
          />
        }
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Transaction</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead className="hidden md:table-cell">Gateway</TableHead>
            <TableHead className="hidden sm:table-cell">Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.isPending
            ? Array.from({ length: 5 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={7}>
                    <Skeleton className="h-7" />
                  </TableCell>
                </TableRow>
              ))
            : query.data?.map((t, i) => (
                <MotionTableRow key={t.id} index={i} style={{ opacity: query.isPlaceholderData ? 0.6 : 1 }}>
                  <TableCell>
                    <p className="font-mono text-xs">{t.id}</p>
                    <p className="text-xs text-muted-foreground">{t.bookingId}</p>
                  </TableCell>
                  <TableCell className="font-medium">{t.customer.name}</TableCell>
                  <TableCell className="hidden md:table-cell">{t.gateway}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{formatDate(t.date)}</TableCell>
                  <TableCell>
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(t.amount)}</TableCell>
                  <TableCell>
                    {t.status === 'succeeded' && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Refund ${t.id}`}
                        disabled={refund.isPending}
                        onClick={async () => {
                          const ok = await confirm({ title: `Refund ${money(t.amount)}?`, description: `${t.customer.name} gets the money back through ${t.gateway} in 5–10 days. This can't be undone.`, confirmLabel: 'Refund', destructive: true });
                          if (ok) refund.mutate(t.id);
                        }}
                      >
                        <Undo2 />
                      </Button>
                    )}
                  </TableCell>
                </MotionTableRow>
              ))}
        </TableBody>
      </Table>
      {confirmDialog}
    </Card>
  );
}

export default function PaymentsPage() {
  const summary = usePaymentsSummary();
  const packages = usePackages();
  const subs = useSubscriptions();

  return (
    <>
      <PageHeader title="Payments" description="Money in, refunds, packages and memberships." />
      <div className="space-y-6">
        <QueryState query={summary} loading={<Skeleton className="h-28" />}>
          {(s) => (
            <StaggerGroup className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StaggerItem>
                <StatCard label="Gross volume" icon={DollarSign} value={s.grossVolume} prefix="$" hint="Last 30 days" />
              </StaggerItem>
              <StaggerItem>
                <StatCard label="Monthly recurring" icon={Repeat} value={s.mrr} prefix="$" hint={`${s.subscribers} subscribers`} />
              </StaggerItem>
              <StaggerItem>
                <StatCard label="Refunded" icon={RotateCcw} value={s.refunded} prefix="$" />
              </StaggerItem>
              <StaggerItem>
                <StatCard label="Failed payments" icon={AlertTriangle} value={s.failed} hint="Recovery workflow is retrying" />
              </StaggerItem>
            </StaggerGroup>
          )}
        </QueryState>
        <Transactions />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeaderRow title="Session packages" description="Prepaid bundles customers redeem at booking." />
            <CardContent>
              <QueryState query={packages} loading={<Skeleton className="h-32" />}>
                {(list) => (
                  <div className="divide-y">
                    {list.map((p) => (
                      <div key={p.name} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.sessions} sessions · valid {p.validity}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">{money(p.price)}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.active} active / {p.sold} sold
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </QueryState>
            </CardContent>
          </Card>
          <Card>
            <CardHeaderRow title="Memberships" description="Recurring plans billed automatically." />
            <CardContent>
              <QueryState query={subs} loading={<Skeleton className="h-32" />}>
                {(list) => (
                  <div className="divide-y">
                    {list.map((p) => (
                      <div key={p.name} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Users className="size-3" />
                            {p.subscribers} subscribers
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            {money(p.price)}
                            <span className="font-normal text-muted-foreground">/{p.cycle === 'month' ? 'mo' : 'yr'}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">{money(p.mrr)} MRR</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </QueryState>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
