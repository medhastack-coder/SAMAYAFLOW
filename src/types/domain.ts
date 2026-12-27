/**
 * Shapes returned by the REST API. Dates are ISO 8601 strings in UTC;
 * the UI converts them for display.
 */
export type IconKey =
  | 'hand'
  | 'activity'
  | 'video'
  | 'sun'
  | 'sparkles'
  | 'apple'
  | 'star'
  | 'calendar'
  | 'mail'
  | 'users'
  | 'credit-card'
  | 'indian-rupee'
  | 'wallet'
  | 'target'
  | 'filter'
  | 'zap'
  | 'webhook'
  | 'message-square'
  | 'message-circle'
  | 'send'
  | 'tag'
  | 'globe';

export type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled' | 'noshow' | 'rejected';
export type PaymentStatus = 'paid' | 'unpaid' | 'refunded' | 'free';
export type ServiceType = 'one' | 'group';
export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  /** Extra durations a customer may choose on the booking page */
  durations: number[];
  price: number;
  /** Price per duration when it differs from `price` */
  priceByDuration?: Record<number, number>;
  type: ServiceType;
  capacity?: number;
  location: string;
  mode: 'in-person' | 'online' | 'group';
  color: string;
  icon: IconKey;
  bookings: number;
  active: boolean;
  bufferBefore?: number;
  bufferAfter?: number;
  minNoticeHours?: number;
  requiresApproval?: boolean;
  allowReschedule?: boolean;
}

export type ServiceInput = Pick<
  Service,
  'name' | 'description' | 'duration' | 'price' | 'type' | 'location' | 'color' | 'bufferBefore' | 'bufferAfter' | 'minNoticeHours' | 'requiresApproval' | 'allowReschedule'
>;

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  services: string[];
  utilization: number;
  rating: number;
  accepting: boolean;
  permission: 'Owner' | 'Admin' | 'Employee';
  /** Weekdays (0 = Sunday) this person never works */
  daysOff: number[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  visits: number;
  spent: number;
  source: string;
  tags: string[];
  since: string;
}

export interface BookingHistoryEntry {
  label: string;
  at: string;
}

export interface Booking {
  id: string;
  service: Pick<Service, 'id' | 'name' | 'color' | 'duration' | 'location' | 'price' | 'icon'>;
  provider: Pick<TeamMember, 'id' | 'name'>;
  customer: Pick<Customer, 'id' | 'name' | 'email' | 'phone'>;
  start: string;
  end: string;
  status: BookingStatus;
  paid: PaymentStatus;
  amount: number;
  notes: string;
  answers: Record<string, string>;
  history: BookingHistoryEntry[];
}

export interface NewBookingInput {
  customerName: string;
  serviceId: string;
  providerId: string;
  status: 'confirmed' | 'pending';
  start: string;
  note: string;
  notify: boolean;
}

export interface Transaction {
  id: string;
  bookingId: string;
  customer: Pick<Customer, 'id' | 'name'>;
  amount: number;
  gateway: 'Stripe' | 'Razorpay' | 'PayPal';
  status: 'succeeded' | 'failed' | 'refunded';
  date: string;
}

export interface SessionPackage {
  name: string;
  sessions: number;
  price: number;
  validity: string;
  sold: number;
  active: number;
}

export interface Subscription {
  name: string;
  price: number;
  cycle: 'month' | 'year';
  subscribers: number;
  mrr: number;
}

export type WorkflowAction = 'Email' | 'SMS' | 'WhatsApp' | 'Webhook';
export interface Workflow {
  id: string;
  name: string;
  trigger: string;
  actions: WorkflowAction[];
  active: boolean;
  runs: number;
  success: number;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  icon: IconKey;
  connected: boolean;
}

export interface AppNotification {
  id: string;
  kind: 'booked' | 'approval' | 'payment' | 'cancelled' | 'member';
  title: string;
  detail: string;
  time: string;
}

export type WeeklySchedule = Record<Weekday, [string, string][]>;

export interface DateOverride {
  id: string;
  date: string;
  label: string;
  hours: string;
}

export interface Availability {
  memberId: string | 'studio';
  timeZone: string;
  week: WeeklySchedule;
  overrides: DateOverride[];
}

export type FormFieldType =
  | 'text'
  | 'long-text'
  | 'email'
  | 'phone'
  | 'dropdown'
  | 'checkbox'
  | 'radio'
  | 'file'
  | 'consent'
  | 'hidden';

export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  locked?: boolean;
  options?: string[];
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  /** Demo data only, until plans arrive with the first release */
  plan?: 'Starter' | 'Pro' | 'Teams';
  icon?: 'flower' | 'scissors' | 'briefcase';
}

/** Server-defined roles. The server decides permissions; the UI only reads them. */
export type Role = 'owner' | 'admin' | 'staff' | 'customer' | 'superadmin';

export interface Session {
  user: {
    id: string;
    name: string;
    email: string;
    twoFactorEnabled: boolean;
    /** Set while an owner still has to turn two-factor on */
    twoFactorRequiredBy: string | null;
  };
  role: Role;
  /** Team member id when the user is a service provider */
  memberId?: string;
  /** Null for a user who has not created or joined one */
  workspace: Workspace | null;
  workspaces: Workspace[];
  permissions: string[];
}
