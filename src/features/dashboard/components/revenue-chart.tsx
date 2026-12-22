import { useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/misc';
import { ErrorState } from '@/components/query-state';
import { ChartTooltip, LegendDot } from '@/components/chart';
import { axisProps, gridProps } from '@/design-system/chart';
import { money } from '@/lib/format';
import { useRevenue } from '../hooks';
import type { RevenueRange } from '../api';

export function RevenueChart() {
  const [range, setRange] = useState<RevenueRange>('12w');
  const query = useRevenue(range);

  return (
    <Card>
      <CardHeaderRow
        title="Revenue & bookings"
        description={
          <span className="flex gap-4">
            <LegendDot color="var(--chart-1)">Revenue</LegendDot>
            <LegendDot color="var(--chart-2)">Bookings</LegendDot>
          </span>
        }
        action={
          <Tabs
            size="sm"
            aria-label="Range"
            value={range}
            onValueChange={setRange}
            items={[
              { value: '12w', label: '12 weeks' },
              { value: '6m', label: '6 months' },
              { value: '1y', label: '1 year' },
            ]}
          />
        }
      />
      <CardContent className="h-72">
        {query.isPending ? (
          <Skeleton className="size-full" />
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={query.data} margin={{ left: -8, right: 4, top: 4 }} style={{ opacity: query.isPlaceholderData ? 0.5 : 1, transition: 'opacity .2s' }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis yAxisId="r" {...axisProps} tickFormatter={(v: number) => `$${v / 1000}k`} width={48} />
              <YAxis yAxisId="b" orientation="right" {...axisProps} width={32} />
              <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={<ChartTooltip format={(v, k) => (k === 'revenue' ? money(v) : String(v))} />} />
              <Bar yAxisId="r" dataKey="revenue" name="Revenue" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={700} />
              <Line yAxisId="b" dataKey="bookings" name="Bookings" stroke="var(--chart-2)" strokeWidth={2} dot={false} type="monotone" animationDuration={900} />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
