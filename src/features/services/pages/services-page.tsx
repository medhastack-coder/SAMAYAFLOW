import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Copy, MapPin, MoreHorizontal, Pencil, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { AppIcon } from '@/components/icons';
import { UserAvatar } from '@/components/user-avatar';
import { useTeam } from '@/features/team/hooks';
import { useUiStore } from '@/stores/ui-store';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { useDuplicateService, useServices, useToggleService } from '../hooks';
import type { ServiceWithProviders } from '../api';

type Filter = 'all' | 'active' | 'hidden';

function ServiceCard({ service: s, index }: { service: ServiceWithProviders; index: number }) {
  const toggle = useToggleService();
  const duplicate = useDuplicateService();
  const team = useTeam();
  const openEditor = useUiStore((st) => st.openServiceEditor);
  const providers = team.data?.filter((t) => s.providerIds.includes(t.id)) ?? [];

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ ...spring.gentle, delay: Math.min(index * 0.04, 0.3) }}>
      <Card className={cn('group h-full transition-shadow hover:shadow-md', !s.active && 'opacity-60')}>
        <div className="h-1 rounded-t-xl" style={{ background: s.color }} />
        <CardContent className="flex h-full flex-col pt-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in oklab, ${s.color} 15%, transparent)`, color: s.color }}>
              <AppIcon name={s.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <button onClick={() => openEditor(s.id)} className="text-left font-semibold hover:underline">
                {s.name}
              </button>
              <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${s.name}`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => openEditor(s.id)}>
                  <Pencil />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => duplicate.mutate(s.id)}>
                  <Copy />
                  Duplicate
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" />
              {s.durations.join(' / ')} min
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {s.location}
            </span>
            {s.type === 'group' && (
              <span className="flex items-center gap-1">
                <Users className="size-3.5" />
                Up to {s.capacity}
              </span>
            )}
          </div>
          <div className="mt-auto flex items-center justify-between pt-5">
            <div className="flex -space-x-2">
              {providers.map((p) => (
                <UserAvatar key={p.id} name={p.name} className="size-7 border-2 border-card text-[10px]" />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold">{money(s.price, 'Free')}</span>
              <Switch checked={s.active} onCheckedChange={(active) => toggle.mutate({ id: s.id, active })} aria-label={s.active ? `Hide ${s.name}` : `Publish ${s.name}`} />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{s.bookings} bookings</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function ServicesPage() {
  const query = useServices();
  const openEditor = useUiStore((s) => s.openServiceEditor);
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <>
      <PageHeader
        title="Services"
        description="What customers can book, for how long and at what price."
        actions={
          <Button onClick={() => openEditor('new')}>
            <Plus />
            New service
          </Button>
        }
      />
      <QueryState query={query}>
        {(services) => {
          const list = services.filter((s) => filter === 'all' || (filter === 'active') === s.active);
          return (
            <>
              <Tabs
                className="mb-4"
                aria-label="Service filter"
                value={filter}
                onValueChange={setFilter}
                items={[
                  { value: 'all', label: 'All', count: services.length },
                  { value: 'active', label: 'Published', count: services.filter((s) => s.active).length },
                  { value: 'hidden', label: 'Hidden', count: services.filter((s) => !s.active).length },
                ]}
              />
              <motion.div layout className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence>
                  {list.map((s, i) => (
                    <ServiceCard key={s.id} service={s} index={i} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
