import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useNavigate } from 'react-router';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Kbd } from '@/components/ui/misc';
import { WORKSPACE_ICONS } from '@/components/icons';
import { useSession, useSwitchWorkspace } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';
import { sidebarItemClass } from './sidebar';

export function WorkspaceSwitcher() {
  const { data: session } = useSession();
  const switchWs = useSwitchWorkspace();
  const navigate = useNavigate();
  const current = session?.workspace;
  if (!session || !current) return null;
  const Icon = WORKSPACE_ICONS[current.icon ?? 'briefcase'];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(sidebarItemClass, 'h-12')}>
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Icon />
        </span>
        <span className="min-w-0 flex-1 text-left leading-tight">
          <span className="block truncate font-semibold text-foreground">{current.name}</span>
          {current.plan && <span className="block text-xs text-muted-foreground">{current.plan} plan</span>}
        </span>
        <ChevronsUpDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        {session.workspaces.map((w, i) => {
          const WIcon = WORKSPACE_ICONS[w.icon ?? 'briefcase'];
          return (
            <DropdownMenuItem key={w.id} onSelect={() => w.id !== current.id && switchWs.mutate(w.id)}>
              <span className="flex size-6 items-center justify-center rounded-sm border">
                <WIcon className="!size-3.5" />
              </span>
              {w.name}
              {w.id === current.id ? <Check className="ml-auto" /> : <Kbd className="ml-auto">⌘{i + 1}</Kbd>}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/welcome')}>
          <span className="flex size-6 items-center justify-center rounded-sm border">
            <Plus className="!size-3.5" />
          </span>
          Add workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
