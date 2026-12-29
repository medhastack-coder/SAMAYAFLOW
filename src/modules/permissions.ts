/**
 * Permission names the server grants in GET /me. The frontend only uses them
 * to decide what to show; the API enforces every one of them again.
 */
export const P = {
  // Business admin portal
  dashboardView: 'dashboard.view',
  calendarView: 'calendar.view',
  bookingsView: 'bookings.view',
  bookingsManage: 'bookings.manage',
  servicesManage: 'services.manage',
  availabilityManage: 'availability.manage',
  teamManage: 'team.manage',
  customersView: 'customers.view',
  customersManage: 'customers.manage',
  customersExport: 'customers.export',
  formsManage: 'forms.manage',
  pagesManage: 'pages.manage',
  paymentsManage: 'payments.manage',
  automationManage: 'automation.manage',
  analyticsView: 'analytics.view',
  integrationsManage: 'integrations.manage',
  settingsManage: 'settings.manage',
  // Staff portal
  scheduleOwn: 'schedule.own',
  availabilityOwn: 'availability.own',
  customersAssigned: 'customers.assigned',
  // Super admin portal
  platformView: 'platform.view',
  platformWorkspaces: 'platform.workspaces',
  platformPlans: 'platform.plans',
  platformSystem: 'platform.system',
} as const;

export type Permission = (typeof P)[keyof typeof P];
