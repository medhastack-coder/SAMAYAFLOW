import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Permission } from './permissions';

export type Portal = 'business' | 'staff' | 'admin';

export interface ModuleDefinition {
  /** Unique id; also the URL segment under the portal's base path */
  id: string;
  portal: Portal;
  /** Sidebar section heading */
  group: string;
  label: string;
  icon: LucideIcon;
  /** Permission the server must grant for the module to appear */
  permission: Permission;
  /** Set false to ship a module dark without removing it */
  visible?: boolean;
  /** Optional live count next to the nav item */
  badge?: 'pendingBookings';
  component: LazyExoticComponent<ComponentType>;
}
