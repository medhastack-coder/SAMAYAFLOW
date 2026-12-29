import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, Building2, Clock, Copy, MapPin, MoreHorizontal, Pencil, Phone, Plus, Scissors, Users, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Switch } from '@/components/ui/switch';
import { Tabs } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { AppIcon } from '@/components/icons';
import { UserAvatar } from '@/components/user-avatar';
import { useProviders } from '@/features/team/hooks';
import { useUiStore } from '@/stores/ui-store';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { defaultDuration, type CatalogService } from '../api';
import { LocationsDialog } from '../components/locations-dialog';
import { useArchiveService, useDuplicateService, useLocations, useServices, useToggleService } from '../hooks';

type Filter = 'all' | 'active' | 'hidden';

function ServiceCard({ service: s, index }: { service: CatalogService; index: number }) {
  const toggle = useToggleService();
  const duplicate = useDuplicateService();
  const archive = useArchiveService();
  const [confirm, confirmDialog] = useConfirm();
  const team = useProviders();
  const locations = useLocations();
  const openEditor = useUiStore((st) => st.openServiceEditor);
  const providers = team.data?.filter((t) => s.providerIds.includes(t.id)) ?? [];
  const places = locations.data?.filter((l) => s.locationIds.includes(l.id)).map((l) => l.name) ?? [];
  const [PlaceIcon, place] = s.mode === 'online' ? [Video, 'Online'] : s.mode === 'phone' ? [Phone, 'By phone'] : [MapPin, places.join(', ') || 'In person'];

  const remove = async () => {
    const ok = await confirm({ title: `Archive ${s.name}?`, description: 'Customers can no longer book it, and it leaves this list. Existing bookings are kept.', confirmLabel: 'Archive', destructive: true });
    if (ok) archive.mutate(s.id);
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ ...spring.gentle, delay: Math.min(index * 0.04, 0.3) }}>
      {confirmDialog}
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
                <DropdownMenuItem onSelect={() => void remove()}>
                  <Archive />
                  Archive
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="size-3.5" />
              {s.durations.map((d) => d.minutes).join(' / ')} min
            </span>
            <span className="flex items-center gap-1">
              <PlaceIcon className="size-3.5" />
              {place}
            </span>
            {s.type === 'group' && (
              <span className="flex items-center gap-1">
                <Users className="size-3.5" />
                Group
              </span>
            )}
          </div>
          <div className="mt-auto flex items-center justify-between pt-5">
            <div className="flex -space-x-2">
              {team.data && !providers.length && <span className="text-xs text-muted-foreground">No provider yet</span>}
              {providers.slice(0, 5).map((p) => (
                <UserAvatar key={p.id} name={p.name} className="size-7 border-2 border-card text-[10px]" />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold">{formatMoney(defaultDuration(s).price, 'Free')}</span>
              <Switch checked={s.active} onCheckedChange={(active) => toggle.mutate({ id: s.id, active })} aria-label={s.active ? `Hide ${s.name}` : `Publish ${s.name}`} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function ServicesPage() {
  const query = useServices();
  const openEditor = useUiStore((s) => s.openServiceEditor);
  const [filter, setFilter] = useState<Filter>('all');
  const [showLocations, setShowLocations] = useState(false);

  return (
    <>
      <PageHeader
        title="Services"
        description="What customers can book, for how long and at what price."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowLocations(true)}>
              <Building2 />
              Locations
            </Button>
            <Button onClick={() => openEditor('new')}>
              <Plus />
              New service
            </Button>
          </div>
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
              {list.length === 0 && <EmptyState icon={Scissors}>{services.length ? 'No services here.' : 'Add your first service so customers have something to book.'}</EmptyState>}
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
      <LocationsDialog open={showLocations} onOpenChange={setShowLocations} />
    </>
  );
}
