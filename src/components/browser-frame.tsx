import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Fake browser chrome used to frame product previews. */
export function BrowserFrame({ url, actions, children, className }: { url: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-xl border bg-card text-left shadow-xl', className)}>
      <div className="flex h-10 items-center gap-2 border-b bg-muted/40 px-4">
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="ml-3 flex-1 truncate font-mono text-xs text-muted-foreground">{url}</span>
        {actions}
      </div>
      {children}
    </div>
  );
}
