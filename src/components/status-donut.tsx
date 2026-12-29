import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { ChartTooltip, LegendDot } from '@/components/chart';
import { STATUS_CHART_COLORS, STATUS_STYLES, type StatusKey } from '@/design-system/status';

/** Donut of booking counts by status, with the total in the middle. */
export function StatusDonut({ counts }: { counts: Partial<Record<StatusKey, number>> }) {
  const data = Object.entries(counts)
    .filter(([k, v]) => v && STATUS_CHART_COLORS[k])
    .map(([k, v]) => ({ key: k, name: STATUS_STYLES[k as StatusKey].label, value: v as number }));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div>
      <div className="relative h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="95%" paddingAngle={2} stroke="none" animationDuration={800}>
              {data.map((d) => (
                <Cell key={d.key} fill={STATUS_CHART_COLORS[d.key]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <AnimatedNumber value={total} className="text-2xl font-bold" />
            <p className="text-xs text-muted-foreground">bookings</p>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
        {data.map((d) => (
          <div key={d.key} className="flex items-center justify-between">
            <LegendDot color={STATUS_CHART_COLORS[d.key]}>{d.name}</LegendDot>
            <span className="text-xs font-medium tabular-nums">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
