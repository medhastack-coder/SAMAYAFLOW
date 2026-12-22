import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatusDonut } from '@/components/status-donut';
import { UserAvatar } from '@/components/user-avatar';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { ChartTooltip } from '@/components/chart';
import { axisProps, gridProps } from '@/design-system/chart';
import { downloadCsv } from '@/lib/csv';
import { formatTime, money } from '@/lib/format';
import { ease } from '@/design-system/motion';
import { useAnalyticsOverview } from '../hooks';
import type { AnalyticsOverview } from '../api';

function Funnel({ steps }: { steps: AnalyticsOverview['funnel'] }) {
  const max = steps[0]?.value ?? 1;
  return (
    <div className="space-y-3">
      {steps.map((s, i) => {
        const pct = (s.value / max) * 100;
        const drop = i > 0 ? Math.round((1 - s.value / steps[i - 1].value) * 100) : null;
        return (
          <div key={s.label}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{s.label}</span>
              <span className="tabular-nums text-muted-foreground">
                {s.value.toLocaleString()}
                {drop !== null && <span className="ml-2 text-xs text-destructive">−{drop}%</span>}
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-md bg-muted">
              <motion.div
                className="h-full rounded-md bg-chart-1"
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: i * 0.08, ease: ease.out }}
                style={{ opacity: 1 - i * 0.12 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Heatmap({ data }: { data: AnalyticsOverview['heatmap'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-xs">
        <thead>
          <tr>
            <th />
            {data.hours.map((h) => (
              <th key={h} className="font-normal text-muted-foreground">
                {formatTime(new Date(2000, 0, 1, h)).replace(':00', '')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.days.map((d, di) => (
            <tr key={d}>
              <td className="pr-2 text-muted-foreground">{d}</td>
              {data.values[di].map((v, hi) => (
                <td key={hi} className="p-0">
                  <motion.div
                    title={`${d} ${data.hours[hi]}:00 · ${Math.round(v * 100)}% busy`}
                    className="h-7 min-w-7 rounded bg-chart-2"
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: 0.12 + v * 0.88, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: (di + hi) * 0.015 }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalyticsPage() {
  const query = useAnalyticsOverview();

  const exportCsv = (d: AnalyticsOverview) => {
    downloadCsv('team-performance.csv', [['Provider', 'Bookings', 'Completed', 'No-shows', 'Revenue', 'Utilisation %'], ...d.team.map((t) => [t.name, t.bookings, t.completed, t.noShows, t.revenue, t.utilization])]);
    toast.success('Report downloaded');
  };

  return (
    <QueryState query={query}>
      {(d) => (
        <>
          <PageHeader
            title="Analytics"
            description="Where bookings come from and how your team performs."
            actions={
              <Button variant="outline" onClick={() => exportCsv(d)}>
                <Download />
                Export report
              </Button>
            }
          />
          <StaggerGroup className="space-y-6">
            <StaggerItem className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeaderRow title="Booking funnel" description="Last 30 days, public booking page" />
                <CardContent>
                  <Funnel steps={d.funnel} />
                </CardContent>
              </Card>
              <Card>
                <CardHeaderRow title="Status breakdown" />
                <CardContent>
                  <StatusDonut counts={{ confirmed: d.statusCounts.confirmed, pending: d.statusCounts.pending, completed: d.statusCounts.completed, cancelled: d.statusCounts.cancelled, noshow: d.statusCounts.noshow }} />
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeaderRow title="Revenue by service" />
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={d.revenueByService} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid {...gridProps} vertical horizontal={false} />
                      <XAxis type="number" {...axisProps} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
                      <YAxis type="category" dataKey="name" {...axisProps} width={110} />
                      <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={<ChartTooltip format={(v) => money(v)} />} />
                      <Bar dataKey="revenue" name="Revenue" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={22} animationDuration={800} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeaderRow title="Traffic sources" description="Share of confirmed bookings" />
                <CardContent className="space-y-3">
                  {d.sources.map((s, i) => (
                    <div key={s.name} className="flex items-center gap-3 text-sm">
                      <span className="w-32 shrink-0">{s.name}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <motion.div className="h-full rounded-full bg-chart-2" initial={{ width: 0 }} whileInView={{ width: `${s.value * 2.5}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.06, ease: ease.out }} />
                      </div>
                      <span className="w-10 text-right tabular-nums text-muted-foreground">{s.value}%</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card>
                <CardHeaderRow title="Busiest times" description="Darker means more bookings" />
                <CardContent>
                  <Heatmap data={d.heatmap} />
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="overflow-hidden">
                <CardHeaderRow title="Team performance" />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead>
                      <TableHead className="text-right">Bookings</TableHead>
                      <TableHead className="hidden text-right sm:table-cell">Completed</TableHead>
                      <TableHead className="hidden text-right sm:table-cell">No-shows</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Utilisation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {d.team.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>
                          <span className="flex items-center gap-2 font-medium">
                            <UserAvatar name={t.name} className="size-7 text-[10px]" />
                            {t.name}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{t.bookings}</TableCell>
                        <TableCell className="hidden text-right tabular-nums sm:table-cell">{t.completed}</TableCell>
                        <TableCell className="hidden text-right tabular-nums sm:table-cell">{t.noShows}</TableCell>
                        <TableCell className="text-right tabular-nums">{money(t.revenue)}</TableCell>
                        <TableCell className="hidden text-right tabular-nums md:table-cell">{t.utilization}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </StaggerItem>
          </StaggerGroup>
        </>
      )}
    </QueryState>
  );
}
