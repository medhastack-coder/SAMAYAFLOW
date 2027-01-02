import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { pad2 } from '@/lib/format';
import { cn } from '@/lib/utils';

const secondsUntil = (iso: string) => Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 1000));

/** Counts down a held time. When it ends the form stays, because the server still accepts it if nobody took the time. */
export function HoldTimer({ expiresAt }: { expiresAt: string }) {
  const [left, setLeft] = useState(() => secondsUntil(expiresAt));
  useEffect(() => {
    const t = setInterval(() => setLeft(secondsUntil(expiresAt)), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  if (left === 0) return <p className="text-sm text-muted-foreground">We no longer hold this time, but you can still book it if nobody else has.</p>;
  return (
    <Badge variant="outline" role="timer" className={cn('gap-1.5', left < 60 && 'border-destructive text-destructive')}>
      <Timer className="!size-3.5" />
      Held for you <b className="font-mono tabular-nums">{`${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`}</b>
    </Badge>
  );
}
