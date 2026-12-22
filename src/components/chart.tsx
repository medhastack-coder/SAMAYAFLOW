import type { ReactNode } from 'react';

interface TooltipEntry {
  name?: ReactNode;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: ReactNode;
  payload?: readonly TooltipEntry[];
  format?: (value: number, key: string) => string;
}

/** Tooltip card in the design-system style. Pass as `content={<ChartTooltip />}`. */
export function ChartTooltip({ active, label, payload, format }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-32 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {label !== undefined && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-[2px]" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-medium tabular-nums">{typeof p.value === 'number' && format ? format(p.value, String(p.dataKey)) : p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function LegendDot({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className="size-2 rounded-[2px]" style={{ background: color }} />
      {children}
    </span>
  );
}
