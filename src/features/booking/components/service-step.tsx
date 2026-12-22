import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Users, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs } from '@/components/ui/tabs';
import { AppIcon } from '@/components/icons';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import type { Service } from '@/types/domain';

const MODES = { 'in-person': [MapPin, 'In-person'], online: [Video, 'Online'], group: [Users, 'Group'] } as const;
type Filter = 'all' | Service['mode'];

interface Props {
  services: Service[];
  selected: Service | null;
  duration: number | null;
  onSelect: (s: Service, duration?: number) => void;
}

export function ServiceStep({ services, selected, duration, onSelect }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const list = services.filter((s) => filter === 'all' || s.mode === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Select a service</h2>
          <p className="text-sm text-muted-foreground">Choose what you'd like to book.</p>
        </div>
        <Tabs
          value={filter}
          onValueChange={setFilter}
          aria-label="Service type"
          items={[
            { value: 'all', label: 'All' },
            { value: 'in-person', label: 'In-person' },
            { value: 'online', label: 'Online' },
            { value: 'group', label: 'Group' },
          ]}
        />
      </div>
      <motion.div layout className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Services">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((s, i) => {
            const sel = selected?.id === s.id;
            const from = s.priceByDuration?.[s.durations[0]] ?? s.price;
            const [ModeIcon, modeLabel] = MODES[s.mode];
            return (
              <motion.div
                key={s.id}
                layout
                role="radio"
                aria-checked={sel}
                tabIndex={0}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1, transition: { delay: i * 0.04 } }}
                exit={{ opacity: 0, scale: 0.96 }}
                whileHover={{ y: -2 }}
                transition={spring.gentle}
                onClick={() => onSelect(s)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(s))}
                className={cn('cursor-pointer rounded-lg border bg-card p-4 outline-none transition-[border-color,box-shadow,background-color] hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50', sel && 'border-primary ring-1 ring-primary hover:bg-card')}
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-background">
                    <AppIcon name={s.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium leading-tight">{s.name}</p>
                      <p className="whitespace-nowrap text-sm font-semibold">{from === 0 ? 'Free' : `from $${from}`}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">
                        <ModeIcon />
                        {modeLabel}
                        {s.capacity ? ` · ${s.capacity} seats` : ''}
                      </Badge>
                      {s.durations.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelect(s, d);
                          }}
                        >
                          <Badge variant={sel && duration === d ? 'default' : 'outline'} className="transition-colors">
                            {d} min
                          </Badge>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
