import { useMemo } from 'react';
import { useSession } from '@/features/auth/hooks';
import { modulesFor } from './registry';
import type { ModuleDefinition, Portal } from './types';
import type { Permission } from './permissions';

/**
 * Modules the current user may see in a portal. This only shapes the UI:
 * the API rejects any request the user's permissions don't allow.
 */
export function useModules(portal: Portal): ModuleDefinition[] {
  const { data: session } = useSession();
  return useMemo(() => {
    const granted = new Set(session?.permissions ?? []);
    return modulesFor(portal).filter((m) => m.visible !== false && granted.has(m.permission));
  }, [portal, session?.permissions]);
}

/** Whether the session holds a permission. UI hint only; the API decides. */
export function useCan(permission: Permission) {
  const { data: session } = useSession();
  return !!session?.permissions.includes(permission);
}

/** Modules grouped by their sidebar heading, in registry order */
export function groupModules(modules: ModuleDefinition[]) {
  const groups = new Map<string, ModuleDefinition[]>();
  modules.forEach((m) => groups.set(m.group, [...(groups.get(m.group) ?? []), m]));
  return [...groups.entries()];
}
