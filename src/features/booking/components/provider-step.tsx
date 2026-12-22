import { Shuffle, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SelectableCard } from '@/components/selectable-card';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { UserAvatar } from '@/components/user-avatar';
import type { PublicProvider } from '../api';

interface Props {
  providers: PublicProvider[];
  selectedId: string | null;
  onSelect: (p: PublicProvider) => void;
}

export function ProviderStep({ providers, selectedId, onSelect }: Props) {
  return (
    <div>
      <h2 className="text-lg font-semibold">Select a provider</h2>
      <p className="text-sm text-muted-foreground">Pick someone you know, or choose "Any available" to get the first free provider.</p>
      <StaggerGroup each={0.05} className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Providers">
        {providers.map((p) => (
          <StaggerItem key={p.id}>
            <SelectableCard selected={selectedId === p.id} onClick={() => onSelect(p)} className="flex w-full items-center gap-3 p-4">
              {p.id === 'any' ? (
                <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Shuffle className="size-4" />
                </span>
              ) : (
                <UserAvatar name={p.name} className="size-10 text-sm" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.name}</p>
                <p className="truncate text-sm text-muted-foreground">{p.role}</p>
              </div>
              {p.rating ? (
                <span className="flex items-center gap-1 text-sm">
                  <Star className="size-3.5 fill-current text-warning" />
                  {p.rating}
                </span>
              ) : (
                <Badge variant="secondary">Fastest</Badge>
              )}
            </SelectableCard>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}
