import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

/** Initials avatar. No external images, so nothing to load or leak. */
export function UserAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span title={name} className={cn('inline-flex size-8 shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-medium text-foreground', className)}>
      {initials(name)}
    </span>
  );
}
