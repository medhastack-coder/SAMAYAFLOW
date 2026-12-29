/**
 * In-memory demo database for the mock API. It mirrors what the PHP REST API
 * returns so the UI can be built and demoed without a backend. Delete the
 * src/mocks folder (and set VITE_USE_MOCKS=false) once the API is live.
 */
import type {
  AppNotification,
  BookingStatus,
  Customer,
  FormField,
  Integration,
  Service,
  SessionPackage,
  Subscription,
  PaymentStatus,
  TeamMember,
  Transaction,
  Workflow,
  Workspace,
} from '@/types/domain';
import type { AvailabilityDto } from '@/features/availability/api';
import type { BookingEvent } from '@/features/bookings/api';
import type { Location, ServiceInput } from '@/features/services/api';
import type { Person } from '@/features/team/api';
import { addDays, startOfWeek } from '@/lib/format';

export const workspaces: Workspace[] = [
  { id: 'w1', name: 'Aura Wellness Studio', slug: 'aura-wellness', currency: 'USD', timeZone: 'America/Los_Angeles', plan: 'Pro', icon: 'flower' },
  { id: 'w2', name: 'Glow Beauty Bar', slug: 'glow-beauty', currency: 'USD', timeZone: 'America/Los_Angeles', plan: 'Starter', icon: 'scissors' },
  { id: 'w3', name: 'Morgan Consulting', slug: 'morgan-consulting', currency: 'USD', timeZone: 'America/Los_Angeles', plan: 'Teams', icon: 'briefcase' },
];

export const services: Service[] = [
  { id: 's1', name: 'Deep Tissue Massage', description: 'Firm pressure for chronic muscle tension.', duration: 60, durations: [60, 90], price: 95, priceByDuration: { 60: 95, 90: 130 }, type: 'one', location: 'In-person · Studio', mode: 'in-person', color: '#7c4dff', icon: 'hand', bookings: 182, active: true },
  { id: 's2', name: 'Physiotherapy Assessment', description: 'Movement screening and a treatment plan.', duration: 45, durations: [45], price: 120, type: 'one', location: 'In-person · Studio', mode: 'in-person', color: '#14b8a6', icon: 'activity', bookings: 141, active: true },
  { id: 's3', name: 'Virtual Wellness Consult', description: 'A free 20-minute video call to plan your care.', duration: 20, durations: [20], price: 0, type: 'one', location: 'Google Meet', mode: 'online', color: '#22c55e', icon: 'video', bookings: 96, active: true },
  { id: 's4', name: 'Sunrise Yoga Flow', description: 'Small-group vinyasa class. Mats provided.', duration: 60, durations: [60], price: 22, type: 'group', capacity: 12, location: 'Studio A', mode: 'group', color: '#f59e0b', icon: 'sun', bookings: 268, active: true },
  { id: 's5', name: 'Signature Facial', description: 'Cleanse, exfoliation, mask and LED therapy.', duration: 50, durations: [50, 75], price: 85, priceByDuration: { 50: 85, 75: 115 }, type: 'one', location: 'In-person · Studio', mode: 'in-person', color: '#f43f5e', icon: 'sparkles', bookings: 117, active: true },
  { id: 's6', name: 'Nutrition Coaching', description: 'One-to-one dietary planning by phone or video.', duration: 30, durations: [30, 60], price: 45, priceByDuration: { 30: 45, 60: 80 }, type: 'one', location: 'Zoom', mode: 'online', color: '#84cc16', icon: 'apple', bookings: 54, active: false },
];

export const team: TeamMember[] = [
  { id: 'p1', name: 'Maya Chen', role: 'Lead Massage Therapist', email: 'maya@aurawellness.com', services: ['s1', 's3', 's5'], utilization: 86, rating: 4.9, accepting: true, permission: 'Admin', daysOff: [6] },
  { id: 'p2', name: 'Liam Carter', role: 'Physiotherapist, DPT', email: 'liam@aurawellness.com', services: ['s2', 's3', 's6'], utilization: 74, rating: 4.8, accepting: true, permission: 'Employee', daysOff: [3] },
  { id: 'p3', name: 'Ana Souza', role: 'Yoga & Mobility Coach', email: 'ana@aurawellness.com', services: ['s4', 's3'], utilization: 92, rating: 5.0, accepting: true, permission: 'Employee', daysOff: [1] },
  { id: 'p4', name: 'Noah Kim', role: 'Esthetician & Nutritionist', email: 'noah@aurawellness.com', services: ['s5', 's6', 's1'], utilization: 61, rating: 4.7, accepting: false, permission: 'Employee', daysOff: [5] },
];

const firstNames = ['Emma', 'Jordan', 'Olivia', 'Ethan', 'Sophia', 'Lucas', 'Mia', 'Arjun', 'Chloe', 'Mateo', 'Zara', 'Kenji', 'Isla', 'Omar', 'Leah', 'Ravi', 'Nora', 'Felix', 'Ava', 'Diego'];
const lastNames = ['Wilson', 'Lee', 'Martin', 'Patel', 'Garcia', 'Brown', 'Nguyen', 'Sharma', 'Dubois', 'Rossi', 'Khan', 'Tanaka', 'Murphy', 'Haddad', 'Cohen', 'Iyer', 'Berg', 'Schmidt', 'Lopez', 'Silva'];
const sources = ['Booking page', 'Instagram', 'Google', 'Referral', 'WordPress embed', 'Walk-in'];
const tagSets = [['VIP'], ['New'], [], ['Package'], ['Subscriber'], []];

export const customers: Customer[] = firstNames.map((f, i) => ({
  id: 'c' + (i + 1),
  name: `${f} ${lastNames[i]}`,
  email: `${f.toLowerCase()}.${lastNames[i].toLowerCase()}@mail.com`,
  phone: `+1 415 555 ${String(1000 + i * 37).slice(-4)}`,
  visits: 1 + ((i * 7) % 14),
  spent: 85 + ((i * 131) % 1600),
  source: sources[i % sources.length],
  tags: tagSets[i % tagSets.length],
  since: new Date(2024, (i * 5) % 12, 1 + (i % 27)).toISOString(),
}));

/** Older demo record. The handlers turn it into the shape of the API contract. */
export interface DemoBooking {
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
  events: BookingEvent[];
}

// Bookings spread around the current week so the calendar always looks populated
function seedBookings(): DemoBooking[] {
  const out: DemoBooking[] = [];
  const now = new Date();
  const monday = startOfWeek(now);
  const statuses: BookingStatus[] = ['confirmed', 'confirmed', 'confirmed', 'pending', 'completed', 'cancelled', 'noshow', 'confirmed'];
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let d = -14; d < 21; d++) {
    const day = addDays(monday, d);
    if (day.getDay() === 0) continue;
    const perDay = 3 + Math.floor(rand() * 4);
    const used = new Set<string>();
    for (let k = 0; k < perDay; k++) {
      const p = team[Math.floor(rand() * team.length)];
      const serviceId = p.services[Math.floor(rand() * p.services.length)];
      const s = services.find((x) => x.id === serviceId)!;
      let hour = 9 + Math.floor(rand() * 10);
      while (used.has(p.id + hour)) hour = 9 + ((hour - 8) % 10);
      used.add(p.id + hour);
      const start = new Date(day);
      start.setHours(hour, rand() > 0.5 ? 30 : 0, 0, 0);
      const c = customers[Math.floor(rand() * customers.length)];
      let status = statuses[Math.floor(rand() * statuses.length)];
      if (start < now && (status === 'confirmed' || status === 'pending')) status = rand() > 0.15 ? 'completed' : 'noshow';
      if (start > now && (status === 'completed' || status === 'noshow')) status = 'confirmed';
      const created = addDays(start, -5);
      out.push({
        id: 'BK-' + (24100 + out.length),
        service: { id: s.id, name: s.name, color: s.color, duration: s.duration, location: s.location, price: s.price, icon: s.icon },
        provider: { id: p.id, name: p.name },
        customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
        start: start.toISOString(),
        end: new Date(start.getTime() + s.duration * 60e3).toISOString(),
        status,
        paid: s.price === 0 ? 'free' : status === 'cancelled' ? 'refunded' : rand() > 0.25 ? 'paid' : 'unpaid',
        amount: s.price,
        notes: rand() > 0.6 ? 'Prefers medium pressure. Allergic to lavender oil.' : '',
        events: [
          { type: 'submitted', fromStatus: null, toStatus: 'pending', actor: { type: 'customer', name: c.name }, data: null, at: created.toISOString() },
          ...(status !== 'pending' ? [{ type: status, fromStatus: 'pending', toStatus: status, actor: { type: 'user' as const, name: 'Alex Morgan' }, data: null, at: addDays(start, -4).toISOString() }] : []),
        ],
      });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export const bookings: DemoBooking[] = seedBookings();

export const transactions: Transaction[] = bookings
  .filter((b) => b.paid === 'paid' || b.paid === 'refunded')
  .slice(-24)
  .reverse()
  .map((b, i) => ({
    id: 'TXN-' + (88200 + i),
    bookingId: b.id,
    customer: { id: b.customer.id, name: b.customer.name },
    amount: b.amount,
    gateway: (['Stripe', 'Razorpay', 'PayPal'] as const)[i % 3],
    status: b.paid === 'refunded' ? 'refunded' : i % 11 === 5 ? 'failed' : 'succeeded',
    date: b.start,
  }));

export const packages: SessionPackage[] = [
  { name: '10-Class Yoga Pack', sessions: 10, price: 180, validity: '6 months', sold: 64, active: 41 },
  { name: 'Massage Trio', sessions: 3, price: 255, validity: '3 months', sold: 38, active: 22 },
  { name: 'Rehab Programme', sessions: 6, price: 640, validity: '4 months', sold: 19, active: 11 },
];

export const subscriptions: Subscription[] = [
  { name: 'Unlimited Yoga', price: 129, cycle: 'month', subscribers: 87, mrr: 11223 },
  { name: 'Monthly Massage Club', price: 85, cycle: 'month', subscribers: 52, mrr: 4420 },
  { name: 'Wellness Annual', price: 1490, cycle: 'year', subscribers: 14, mrr: 1738 },
];

export const workflows: Workflow[] = [
  { id: 'w1', name: '24h appointment reminder', trigger: '24h before appointment', actions: ['Email', 'SMS'], active: true, runs: 1284, success: 99.6 },
  { id: 'w2', name: 'Post-visit feedback request', trigger: '2h after completed', actions: ['Email'], active: true, runs: 811, success: 100 },
  { id: 'w3', name: 'No-show follow-up', trigger: 'Booking marked no-show', actions: ['Email', 'Webhook'], active: true, runs: 47, success: 95.7 },
  { id: 'w4', name: 'WhatsApp confirmation', trigger: 'Booking created', actions: ['WhatsApp'], active: false, runs: 0, success: 0 },
  { id: 'w5', name: 'Payment failed recovery', trigger: 'Payment failed', actions: ['Email', 'SMS'], active: true, runs: 23, success: 91.3 },
];

export const integrations: Integration[] = [
  ['Google Calendar', 'Calendars', 'calendar', true],
  ['Microsoft Outlook', 'Calendars', 'mail', false],
  ['Apple Calendar', 'Calendars', 'apple', false],
  ['Google Meet', 'Video', 'video', true],
  ['Zoom', 'Video', 'video', true],
  ['Microsoft Teams', 'Video', 'users', false],
  ['Stripe', 'Payments', 'credit-card', true],
  ['Razorpay', 'Payments', 'indian-rupee', false],
  ['PayPal', 'Payments', 'wallet', true],
  ['HubSpot', 'CRM', 'target', false],
  ['Pipedrive', 'CRM', 'filter', false],
  ['Zapier', 'Automation', 'zap', true],
  ['Webhooks', 'Automation', 'webhook', true],
  ['Twilio SMS', 'Messaging', 'message-square', true],
  ['WhatsApp Business', 'Messaging', 'message-circle', false],
  ['SMTP Email', 'Messaging', 'send', true],
  ['Google Tag Manager', 'Analytics', 'tag', false],
  ['WordPress', 'Website', 'globe', true],
].map(([name, category, icon, connected], i) => ({ id: 'i' + i, name, category, icon, connected }) as Integration);

export const notifications: AppNotification[] = [
  { id: 'n1', kind: 'booked', title: 'Emma Wilson', detail: 'booked Deep Tissue Massage', time: '2 min ago' },
  { id: 'n2', kind: 'approval', title: '3 bookings', detail: 'are waiting for your approval', time: '18 min ago' },
  { id: 'n3', kind: 'payment', title: '$120.00', detail: 'received via Stripe', time: '1 h ago' },
  { id: 'n4', kind: 'cancelled', title: 'Lucas Brown', detail: "cancelled tomorrow's 10:30", time: '3 h ago' },
  { id: 'n5', kind: 'member', title: 'Noah Kim', detail: 'accepted your workspace invite', time: 'Yesterday' },
];

const WEEK: [number, string, string][] = [
  [1, '09:00', '13:00'],
  [1, '14:00', '20:00'],
  [2, '09:00', '20:00'],
  [3, '09:00', '20:00'],
  [4, '09:00', '13:00'],
  [4, '14:00', '20:00'],
  [5, '09:00', '18:00'],
  [6, '10:00', '16:00'],
];

/** By provider id. Providers without an entry follow 'workspace'. */
export const availability: Record<string, AvailabilityDto> = {
  workspace: {
    timeZone: 'America/Los_Angeles',
    usesWorkspaceSchedule: true,
    rules: WEEK.map(([weekday, start, end]) => ({ weekday, start, end, locationId: null })),
    overrides: [
      { date: `${new Date().getFullYear()}-12-24`, label: 'Christmas Eve', type: 'custom_hours', start: '10:00', end: '14:00' },
      { date: `${new Date().getFullYear()}-12-25`, label: 'Christmas Day', type: 'unavailable', start: null, end: null },
      { date: `${new Date().getFullYear() + 1}-01-01`, label: "New Year's Day", type: 'unavailable', start: null, end: null },
    ],
  },
};

export const locations: Location[] = [{ id: 'l1', name: 'Harbor Street studio', address: '221 Harbor St, San Francisco, CA 94105', timeZone: 'America/Los_Angeles', archived: false }];

/** Details the API contract has and the older demo records above do not, by record id */
export const serviceDetails: Record<string, Partial<ServiceInput> & { archived?: boolean }> = {};
export const personDetails: Record<string, Partial<Person> & { archived?: boolean }> = { p1: { phone: '+14155550101' }, p2: { phone: '+14155550102' } };
/** Members who take no bookings, and open invitations */
export const otherPeople: Person[] = [
  { id: 'm1', name: 'Alex Morgan', title: null, email: 'alex@aurawellness.com', phone: null, acceptingBookings: false, maxBookingsPerDay: null, serviceIds: [], locationIds: [], role: 'owner', membershipStatus: 'active', isProvider: false },
];

export const intakeForm: FormField[] = [
  { id: 'f1', label: 'Full name', type: 'text', required: true, locked: true },
  { id: 'f2', label: 'Email', type: 'email', required: true, locked: true },
  { id: 'f3', label: 'Phone', type: 'phone', required: true },
  { id: 'f4', label: 'Is this your first visit?', type: 'dropdown', required: false, options: ['Yes', 'No'] },
  { id: 'f5', label: 'Focus areas', type: 'checkbox', required: false, options: ['Neck', 'Back', 'Legs'] },
  { id: 'f6', label: 'Anything we should know?', type: 'long-text', required: false },
  { id: 'f7', label: 'I agree to the cancellation policy', type: 'consent', required: true },
];

export const bookingLinks = [
  { id: 'l1', name: 'Main booking page', url: 'book.aurawellness.com', kind: 'Public' },
  { id: 'l2', name: 'Deep Tissue Massage', url: 'book.aurawellness.com/deep-tissue', kind: 'Service' },
  { id: 'l3', name: 'Book with Maya Chen', url: 'book.aurawellness.com/maya', kind: 'Employee' },
];

export const pageSettings = {
  accent: '#171717',
  layout: 'Classic',
  headline: 'Book your moment of calm',
  seoTitle: 'Aura Wellness Studio | Massage & Physio in SF',
  metaDescription: 'Book massage, physiotherapy, yoga and facials online in San Francisco.',
  showReviews: true,
  showGallery: true,
  showFaqs: false,
  removeBranding: true,
  customDomain: 'book.aurawellness.com',
};

export const apiKeys = [
  { id: 'k1', name: 'Production website', masked: 'sk_live_••••4f2a', scopes: 'bookings:read, availability:read', expires: 'Never' },
  { id: 'k2', name: 'Zapier', masked: 'sk_live_••••91bc', scopes: 'bookings:write, webhooks', expires: 'Mar 1, 2027' },
];

export const settings = {
  assignmentMode: 'customer' as 'round-robin' | 'collective' | 'customer' | 'manual',
  workspace: {
    name: 'Aura Wellness Studio',
    website: 'https://aurawellness.com',
    email: 'hello@aurawellness.com',
    phone: '+1 (415) 555-0199',
    address: '221 Harbor St, San Francisco, CA 94105',
    description: 'A calm studio for restorative massage, physiotherapy, yoga and skincare.',
  },
  security: {
    twoFactor: true,
    rateLimit: true,
    sessionTimeout: true,
    restrictDownloads: true,
    backups: true,
    retention: false,
  },
  roles: {
    Owner: [1, 1, 1, 1, 1, 1, 1, 1],
    Admin: [1, 1, 1, 1, 1, 1, 0, 0],
    Employee: [1, 1, 0, 1, 0, 0, 0, 0],
    Receptionist: [1, 1, 0, 1, 0, 0, 0, 0],
  } as Record<string, number[]>,
};
