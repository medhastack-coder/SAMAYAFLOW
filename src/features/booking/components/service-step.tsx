import { MapPin, Phone, Video } from 'lucide-react';
import { AppIcon } from '@/components/icons';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { SelectableCard } from '@/components/selectable-card';
import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicService } from '../api';

const MODES = { in_person: [MapPin, 'In person'], online: [Video, 'Online'], phone: [Phone, 'Phone call'] } as const;

interface Props {
  services: PublicService[];
  selected: PublicService | null;
  minutes: number | null;
  onSelect: (s: PublicService, minutes?: number) => void;
}

export function ServiceStep({ services, selected, minutes, onSelect }: Props) {
  return (
    <div>
      <h2 className="text-lg font-semibold">Choose a service</h2>
      <p className="text-sm text-muted-foreground">What would you like to book?</p>
      <StaggerGroup each={0.04} className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Services">
        {services.map((s) => {
          const on = selected?.id === s.id;
          const cheapest = s.durations.reduce((a, b) => (b.price.amount < a.price.amount ? b : a));
          const [ModeIcon, mode] = MODES[s.mode];
          return (
            <StaggerItem key={s.id} className="flex flex-col">
              <SelectableCard selected={on} onClick={() => onSelect(s)} className={cn('flex w-full flex-1 items-start gap-3 p-4', on && s.durations.length > 1 && 'rounded-b-none')}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-background">
                  <AppIcon name={s.icon} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="break-words font-medium leading-tight">{s.name}</span>
                    <span className="whitespace-nowrap text-sm font-semibold">
                      {s.durations.length > 1 && cheapest.price.amount > 0 && 'from '}
                      {formatMoney(cheapest.price, 'Free')}
                    </span>
                  </span>
                  {s.description && <span className="mt-1 block text-sm text-muted-foreground">{s.description}</span>}
                  <span className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">
                      <ModeIcon />
                      {mode}
                    </Badge>
                    <Badge variant="outline">{s.durations.map((d) => d.minutes).join(' / ')} min</Badge>
                    {s.requiresApproval && <Badge variant="outline">Needs approval</Badge>}
                  </span>
                </span>
              </SelectableCard>
              {on && s.durations.length > 1 && (
                <div role="radiogroup" aria-label="Length" className="flex flex-wrap gap-2 rounded-b-lg border border-t-0 border-primary bg-muted/30 p-3 ring-1 ring-primary">
                  {s.durations.map((d) => (
                    <SelectableCard key={d.minutes} selected={minutes === d.minutes} onClick={() => onSelect(s, d.minutes)} className="px-3 py-2 text-sm">
                      <b className="font-medium">{d.minutes} min</b> · {formatMoney(d.price, 'Free')}
                    </SelectableCard>
                  ))}
                </div>
              )}
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </div>
  );
}
