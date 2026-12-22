import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MotionTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { money } from '@/lib/format';
import { useInvoices } from '../hooks';

export default function PortalPaymentsPage() {
  const query = useInvoices();
  return (
    <>
      <PageHeader title="Payments" description="Receipts for everything you've paid." />
      <QueryState query={query}>
        {(invoices) => (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="hidden sm:table-cell">Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv, i) => (
                  <MotionTableRow key={inv.id} index={i}>
                    <TableCell className="font-mono text-xs">{inv.id}</TableCell>
                    <TableCell className="font-medium">{inv.description}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{inv.date}</TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(inv.amount)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon-sm" aria-label={`Download ${inv.id}`} onClick={() => toast.info(`${inv.id}.pdf is downloading`)}>
                        <Download />
                      </Button>
                    </TableCell>
                  </MotionTableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </QueryState>
    </>
  );
}
