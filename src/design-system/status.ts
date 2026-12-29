/** Status → label and dot colour, shared by every status badge in the app. */
export const STATUS_STYLES = {
  confirmed: { label: 'Confirmed', dot: 'bg-success' },
  active: { label: 'Active', dot: 'bg-success' },
  succeeded: { label: 'Succeeded', dot: 'bg-success' },
  paid: { label: 'Paid', dot: 'bg-success' },
  pending: { label: 'Pending', dot: 'bg-warning' },
  invited: { label: 'Invited', dot: 'bg-warning' },
  trial: { label: 'Trial', dot: 'bg-warning' },
  unpaid: { label: 'Unpaid', dot: 'bg-warning' },
  degraded: { label: 'Degraded', dot: 'bg-warning' },
  completed: { label: 'Completed', dot: 'bg-info' },
  free: { label: 'Free', dot: 'bg-info' },
  group: { label: 'Group', dot: 'bg-info' },
  cancelled: { label: 'Cancelled', dot: 'bg-destructive' },
  rejected: { label: 'Rejected', dot: 'bg-destructive' },
  failed: { label: 'Failed', dot: 'bg-destructive' },
  suspended: { label: 'Suspended', dot: 'bg-destructive' },
  expired: { label: 'Expired', dot: 'bg-muted-foreground' },
  deposit_paid: { label: 'Deposit paid', dot: 'bg-info' },
  partially_refunded: { label: 'Partly refunded', dot: 'bg-muted-foreground' },
  noshow: { label: 'No-show', dot: 'bg-noshow' },
  refunded: { label: 'Refunded', dot: 'bg-muted-foreground' },
  connected: { label: 'Connected', dot: 'bg-success' },
  verified: { label: 'Verified', dot: 'bg-success' },
  operational: { label: 'Operational', dot: 'bg-success' },
} as const;

export type StatusKey = keyof typeof STATUS_STYLES;

/** Colours for chart series that represent booking statuses */
export const STATUS_CHART_COLORS: Record<string, string> = {
  confirmed: 'var(--success)',
  pending: 'var(--warning)',
  completed: 'var(--info)',
  cancelled: 'var(--destructive)',
  noshow: 'var(--noshow)',
  rejected: 'var(--muted-foreground)',
};

/** Swatches offered when picking a service's calendar colour */
export const SERVICE_COLORS = ['#7c4dff', '#14b8a6', '#22c55e', '#f59e0b', '#f43f5e', '#84cc16', '#3b82f6'];

/** Accent colours offered for public booking pages */
export const BRAND_COLORS = ['#171717', '#2563eb', '#16a34a', '#e11d48', '#ea580c', '#7c3aed'];
