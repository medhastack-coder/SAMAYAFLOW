import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { AnimatedNumber } from '@/components/motion/animated-number';

interface StatCardProps {
  label: string;
  icon?: LucideIcon;
  /** Numbers count up; strings are shown as-is */
  value: number | string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  hint?: string;
}

export function StatCard({ label, icon: Icon, value, prefix, suffix, decimals, hint }: StatCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="flex-row items-center justify-between pb-2">
        <p className="text-sm font-medium">{label}</p>
        {Icon && <Icon className="size-4 text-muted-foreground" />}
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold tabular-nums">
          {typeof value === 'number' ? <AnimatedNumber value={value} prefix={prefix} suffix={suffix} decimals={decimals} /> : value}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
