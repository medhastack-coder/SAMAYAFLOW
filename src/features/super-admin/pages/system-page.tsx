import { motion } from 'motion/react';
import { CreditCard, DatabaseBackup, Gauge, KeyRound, ListOrdered, Lock, PauseCircle, ShieldAlert, UserCog, Webhook, Download } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { useSystemStatus } from '../hooks';

const METRIC_ICON: Record<string, LucideIcon> = { gauge: Gauge, 'list-ordered': ListOrdered, webhook: Webhook, 'database-backup': DatabaseBackup };
const AUDIT_ICON: Record<string, LucideIcon> = { lock: Lock, role: UserCog, key: KeyRound, export: Download, suspend: PauseCircle, billing: CreditCard };

export default function SystemPage() {
  const query = useSystemStatus();
  return (
    <>
      <PageHeader title="System & audit" description="Service health and a record of sensitive actions." />
      <QueryState query={query}>
        {(d) => (
          <StaggerGroup className="space-y-6">
            <StaggerItem className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {d.metrics.map((m) => {
                const Icon = METRIC_ICON[m.icon] ?? Gauge;
                return (
                  <Card key={m.label}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between text-sm font-medium">
                        {m.label}
                        <Icon className="size-4 text-muted-foreground" />
                      </div>
                      <p className="mt-2 text-2xl font-bold">{m.value}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </StaggerItem>
            <StaggerItem className="grid gap-6 xl:grid-cols-[340px_1fr]">
              <Card className="h-fit">
                <CardHeaderRow title="Services" />
                <CardContent className="divide-y">
                  {d.services.map((s) => (
                    <div key={s.name} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="flex items-center gap-2">
                        <span className="relative flex size-2">
                          {s.ok && <motion.span className="absolute inset-0 rounded-full bg-success" animate={{ scale: [1, 2.2], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />}
                          <span className={s.ok ? 'relative size-2 rounded-full bg-success' : 'relative size-2 rounded-full bg-warning'} />
                        </span>
                        {s.name}
                      </span>
                      <StatusBadge status={s.ok ? 'operational' : 'degraded'} />
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card className="overflow-hidden">
                <CardHeaderRow title="Audit log" description="Kept for 400 days. Read-only." />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead className="hidden md:table-cell">User</TableHead>
                      <TableHead className="hidden lg:table-cell">IP</TableHead>
                      <TableHead className="text-right">When</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {d.audit.map((a) => {
                      const Icon = AUDIT_ICON[a.kind] ?? ShieldAlert;
                      return (
                        <TableRow key={a.id}>
                          <TableCell>
                            <span className="flex items-center gap-2">
                              <Icon className="size-4 shrink-0 text-muted-foreground" />
                              {a.event}
                            </span>
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">{a.user}</TableCell>
                          <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">{a.ip}</TableCell>
                          <TableCell className="whitespace-nowrap text-right text-muted-foreground">{a.time}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
    </>
  );
}
