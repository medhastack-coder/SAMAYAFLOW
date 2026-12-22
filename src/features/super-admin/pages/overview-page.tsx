import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { motion } from 'motion/react';
import { Building2, CalendarCheck, DollarSign, TrendingDown, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { ChartTooltip } from '@/components/chart';
import { axisProps, gridProps } from '@/design-system/chart';
import { money } from '@/lib/format';
import { ease } from '@/design-system/motion';
import { useAdminOverview, useAssignTicket } from '../hooks';

const PRIORITY_VARIANT = { High: 'destructive', Medium: 'default', Low: 'secondary' } as const;
const PLAN_COLOR = ['var(--chart-3)', 'var(--chart-1)', 'var(--chart-2)'];

export default function AdminOverviewPage() {
  const query = useAdminOverview();
  const assign = useAssignTicket();

  return (
    <>
      <PageHeader title="Platform overview" description="Every workspace on Slotra." />
      <QueryState query={query}>
        {(d) => (
          <StaggerGroup className="space-y-6">
            <StaggerItem className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard label="Workspaces" icon={Building2} value={d.stats.workspaces} />
              <StatCard label="Users" icon={Users} value={d.stats.users} />
              <StatCard label="Bookings" icon={CalendarCheck} value={d.stats.bookings} />
              <StatCard label="MRR" icon={DollarSign} value={d.stats.mrr} prefix="$" />
              <StatCard label="Churn" icon={TrendingDown} value={d.stats.churn} suffix="%" decimals={1} hint="Monthly, logo churn" />
            </StaggerItem>
            <StaggerItem className="grid gap-6 xl:grid-cols-[1fr_340px]">
              <Card>
                <CardHeaderRow title="MRR growth" description="This year" />
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={d.growth} margin={{ left: -8, right: 4, top: 4 }}>
                      <defs>
                        <linearGradient id="mrr-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="month" {...axisProps} />
                      <YAxis {...axisProps} width={48} tickFormatter={(v: number) => `$${v / 1000}k`} />
                      <Tooltip content={<ChartTooltip format={(v, k) => (k === 'mrr' ? money(v) : v.toLocaleString())} />} />
                      <Area dataKey="mrr" name="MRR" stroke="var(--chart-1)" strokeWidth={2} fill="url(#mrr-fill)" type="monotone" animationDuration={900} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeaderRow title="Plan mix" />
                <CardContent className="space-y-4">
                  <div className="flex h-3 overflow-hidden rounded-full">
                    {d.planMix.map((p, i) => (
                      <motion.div key={p.plan} style={{ background: PLAN_COLOR[i] }} initial={{ width: 0 }} animate={{ width: `${p.share}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.1, ease: ease.out }} />
                    ))}
                  </div>
                  {d.planMix.map((p, i) => (
                    <div key={p.plan} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-sm" style={{ background: PLAN_COLOR[i] }} />
                        {p.plan}
                      </span>
                      <span className="tabular-nums text-muted-foreground">{p.share}%</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeaderRow title="Support queue" description={`${d.tickets.length} open tickets`} />
                <CardContent className="divide-y">
                  {d.tickets.map((t) => (
                    <div key={t.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-muted-foreground">{t.workspace}</p>
                      </div>
                      <Badge variant={PRIORITY_VARIANT[t.priority]}>{t.priority}</Badge>
                      <Button size="sm" variant="outline" disabled={assign.isPending} onClick={() => assign.mutate(t.id)}>
                        Assign to me
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeaderRow title="Top workspaces" description="By bookings" />
                <CardContent className="divide-y">
                  {d.topWorkspaces.map((w, i) => (
                    <div key={w.id} className="flex items-center gap-3 py-3">
                      <span className="w-5 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{w.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {w.plan} · {w.members} members
                        </p>
                      </div>
                      <span className="text-sm tabular-nums">{w.bookings.toLocaleString()}</span>
                      <StatusBadge status={w.status} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        )}
      </QueryState>
    </>
  );
}
