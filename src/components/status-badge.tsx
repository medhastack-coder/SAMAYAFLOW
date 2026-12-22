import { cn } from '@/lib/utils';
import { STATUS_STYLES, type StatusKey } from '@/design-system/status';

/** Outline badge with a coloured dot, e.g. ● Confirmed */
export function StatusBadge({ status, label, className }: { status: StatusKey; label?: string; className?: string }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium', className)}>
      <span className={cn('size-1.5 rounded-full', s.dot)} />
      {label ?? s.label}
    </span>
  );
}
