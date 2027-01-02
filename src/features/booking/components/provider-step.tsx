import { MapPin, Shuffle } from 'lucide-react';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { SelectableCard } from '@/components/selectable-card';
import { UserAvatar } from '@/components/user-avatar';
import type { PublicPage } from '../api';
import { providersFor, type WizardState } from '../wizard';

/** Where (only when there is a choice) and with whom. */
export function ProviderStep({ page, state, onChange }: { page: PublicPage; state: WizardState; onChange: (patch: Partial<WizardState>) => void }) {
  const { service, locationId, provider } = state;
  if (!service) return null;
  const places = page.locations.filter((l) => service.locationIds.includes(l.id));
  const choosePlace = places.length > 1;
  const people = choosePlace && !locationId ? [] : providersFor(page, service, locationId);

  const pickPlace = (id: string) => {
    const there = providersFor(page, service, id);
    const keep = provider === 'any' ? there.length > 1 : there.some((p) => p === provider);
    onChange({ locationId: id, provider: keep ? provider : there.length === 1 ? there[0] : null, date: null, startAt: null });
  };
  const pickPerson = (p: NonNullable<WizardState['provider']>) => p !== provider && onChange({ provider: p, date: null, startAt: null });

  return (
    <div className="space-y-6">
      {choosePlace && (
        <div>
          <h2 className="text-lg font-semibold">Choose a location</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Locations">
            {places.map((l) => (
              <SelectableCard key={l.id} selected={locationId === l.id} onClick={() => pickPlace(l.id)} className="flex items-start gap-3 p-4">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block font-medium">{l.name}</span>
                  {l.address && <span className="block text-sm text-muted-foreground">{l.address}</span>}
                </span>
              </SelectableCard>
            ))}
          </div>
        </div>
      )}
      <div>
        <h2 className="text-lg font-semibold">Choose a provider</h2>
        <p className="text-sm text-muted-foreground">
          {choosePlace && !locationId ? 'Choose a location first.' : people.length > 1 ? 'Pick someone, or let us find whoever is free.' : 'This is who offers the service.'}
        </p>
        <StaggerGroup key={locationId} each={0.05} className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Providers">
          {people.length > 1 && (
            <StaggerItem>
              <SelectableCard selected={provider === 'any'} onClick={() => pickPerson('any')} className="flex w-full items-center gap-3 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Shuffle className="size-4" />
                </span>
                <span>
                  <span className="block font-medium">Anyone available</span>
                  <span className="block text-sm text-muted-foreground">Shows the most times</span>
                </span>
              </SelectableCard>
            </StaggerItem>
          )}
          {people.map((p) => (
            <StaggerItem key={p.id}>
              <SelectableCard selected={provider === p} onClick={() => pickPerson(p)} className="flex w-full items-center gap-3 p-4">
                <UserAvatar name={p.name} className="size-10 shrink-0 text-sm" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.name}</span>
                  {p.title && <span className="block truncate text-sm text-muted-foreground">{p.title}</span>}
                </span>
              </SelectableCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </div>
  );
}
