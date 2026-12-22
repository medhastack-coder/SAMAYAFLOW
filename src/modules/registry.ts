import { lazy } from 'react';
import {
  Blocks,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  Clock,
  Contact,
  CreditCard,
  Gem,
  Globe,
  Layers,
  LayoutDashboard,
  ListChecks,
  Server,
  Settings,
  Sunrise,
  Users,
  Workflow,
} from 'lucide-react';
import { P } from './permissions';
import type { ModuleDefinition, Portal } from './types';

/**
 * Central module registry. Navigation, routing and the command palette are
 * all generated from this list, filtered by the permissions in GET /me.
 * To add a module: create its feature folder, then add one entry here.
 */
export const MODULES: ModuleDefinition[] = [
  // ---------------- Business admin ----------------
  { id: 'dashboard', portal: 'business', group: 'Overview', label: 'Dashboard', icon: LayoutDashboard, permission: P.dashboardView, component: lazy(() => import('@/features/dashboard/pages/dashboard-page')) },
  { id: 'calendar', portal: 'business', group: 'Overview', label: 'Calendar', icon: CalendarDays, permission: P.calendarView, component: lazy(() => import('@/features/calendar/pages/calendar-page')) },
  { id: 'bookings', portal: 'business', group: 'Overview', label: 'Bookings', icon: CalendarCheck, permission: P.bookingsView, badge: 'pendingBookings', component: lazy(() => import('@/features/bookings/pages/bookings-page')) },
  { id: 'services', portal: 'business', group: 'Business', label: 'Services', icon: Layers, permission: P.servicesManage, component: lazy(() => import('@/features/services/pages/services-page')) },
  { id: 'availability', portal: 'business', group: 'Business', label: 'Availability', icon: Clock, permission: P.availabilityManage, component: lazy(() => import('@/features/availability/pages/availability-page')) },
  { id: 'team', portal: 'business', group: 'Business', label: 'Team', icon: Users, permission: P.teamManage, component: lazy(() => import('@/features/team/pages/team-page')) },
  { id: 'customers', portal: 'business', group: 'Business', label: 'Customers', icon: Contact, permission: P.customersView, component: lazy(() => import('@/features/customers/pages/customers-page')) },
  { id: 'forms', portal: 'business', group: 'Business', label: 'Booking forms', icon: ListChecks, permission: P.formsManage, component: lazy(() => import('@/features/forms/pages/forms-page')) },
  { id: 'pages', portal: 'business', group: 'Growth', label: 'Booking pages', icon: Globe, permission: P.pagesManage, component: lazy(() => import('@/features/booking-pages/pages/booking-pages-page')) },
  { id: 'payments', portal: 'business', group: 'Growth', label: 'Payments', icon: CreditCard, permission: P.paymentsManage, component: lazy(() => import('@/features/payments/pages/payments-page')) },
  { id: 'automation', portal: 'business', group: 'Growth', label: 'Automation', icon: Workflow, permission: P.automationManage, component: lazy(() => import('@/features/automation/pages/automation-page')) },
  { id: 'analytics', portal: 'business', group: 'Growth', label: 'Analytics', icon: ChartColumn, permission: P.analyticsView, component: lazy(() => import('@/features/analytics/pages/analytics-page')) },
  { id: 'integrations', portal: 'business', group: 'Workspace', label: 'Integrations', icon: Blocks, permission: P.integrationsManage, component: lazy(() => import('@/features/integrations/pages/integrations-page')) },
  { id: 'settings', portal: 'business', group: 'Workspace', label: 'Settings', icon: Settings, permission: P.settingsManage, component: lazy(() => import('@/features/settings/pages/settings-page')) },

  // ---------------- Staff ----------------
  { id: 'today', portal: 'staff', group: 'My work', label: 'Today', icon: Sunrise, permission: P.scheduleOwn, component: lazy(() => import('@/features/staff/pages/today-page')) },
  { id: 'calendar', portal: 'staff', group: 'My work', label: 'My calendar', icon: CalendarDays, permission: P.scheduleOwn, component: lazy(() => import('@/features/staff/pages/staff-calendar-page')) },
  { id: 'availability', portal: 'staff', group: 'My work', label: 'My availability', icon: Clock, permission: P.availabilityOwn, component: lazy(() => import('@/features/staff/pages/staff-availability-page')) },
  { id: 'customers', portal: 'staff', group: 'My work', label: 'My customers', icon: Contact, permission: P.customersAssigned, component: lazy(() => import('@/features/staff/pages/staff-customers-page')) },

  // ---------------- Super admin ----------------
  { id: 'overview', portal: 'admin', group: 'Platform', label: 'Overview', icon: LayoutDashboard, permission: P.platformView, component: lazy(() => import('@/features/super-admin/pages/overview-page')) },
  { id: 'workspaces', portal: 'admin', group: 'Platform', label: 'Workspaces', icon: Building2, permission: P.platformWorkspaces, component: lazy(() => import('@/features/super-admin/pages/workspaces-page')) },
  { id: 'plans', portal: 'admin', group: 'Platform', label: 'Plans', icon: Gem, permission: P.platformPlans, component: lazy(() => import('@/features/super-admin/pages/plans-page')) },
  { id: 'system', portal: 'admin', group: 'Platform', label: 'System & audit', icon: Server, permission: P.platformSystem, component: lazy(() => import('@/features/super-admin/pages/system-page')) },
];

export const PORTAL_BASE: Record<Portal, string> = { business: '/app', staff: '/staff', admin: '/admin' };

export const modulePath = (m: Pick<ModuleDefinition, 'portal' | 'id'>) => `${PORTAL_BASE[m.portal]}/${m.id}`;

export const modulesFor = (portal: Portal) => MODULES.filter((m) => m.portal === portal);
