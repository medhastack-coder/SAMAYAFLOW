import {
  BarChart3,
  BellRing,
  Briefcase,
  CalendarRange,
  Contact,
  CreditCard,
  Dumbbell,
  Globe,
  GraduationCap,
  House,
  Languages,
  Scissors,
  ShieldCheck,
  Stethoscope,
  Users,
  type LucideIcon,
} from 'lucide-react';

// Static marketing copy. It ships with the bundle, so it doesn't go through the API.

export const LOGOS = ['Google Calendar', 'Outlook', 'Zoom', 'Google Meet', 'Stripe', 'Razorpay', 'PayPal', 'HubSpot', 'Zapier', 'WhatsApp', 'WordPress'];

export const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CalendarRange, title: 'Smart availability', text: 'Working hours, split shifts, holidays, buffers and calendar conflicts combined into the slots that are actually free.' },
  { icon: ShieldCheck, title: 'No double bookings', text: 'Every slot is checked again on the server and locked inside a transaction before it is confirmed.' },
  { icon: CreditCard, title: 'Payments & packages', text: 'Take deposits or full payment with Stripe, Razorpay or PayPal. Sell session packs and memberships.' },
  { icon: Users, title: 'Teams & round-robin', text: 'Assign services to staff, share the load fairly, run collective meetings or let customers choose.' },
  { icon: BellRing, title: 'Reminders & workflows', text: 'Automatic email, SMS and WhatsApp messages, follow-ups and webhooks when bookings change.' },
  { icon: Globe, title: 'Branded booking pages', text: 'Your logo, colours, gallery and FAQs. Embed inline, as a popup or as a floating button.' },
  { icon: Contact, title: 'Customer CRM', text: 'Profiles, booking history, notes, files, package balances and communication history.' },
  { icon: Languages, title: 'Languages & time zones', text: 'Visitors see times in their own zone. Appointments are stored in UTC with the IANA zone.' },
  { icon: BarChart3, title: 'Reports & analytics', text: 'Revenue, conversion, no-shows, UTM sources and staff performance, exportable to CSV.' },
];

export const STEPS = [
  ['Create a workspace', 'Add your business details, logo, time zone and locations.'],
  ['Add services', 'Set duration, price, location and booking rules for each service.'],
  ['Set availability', 'Invite staff, connect calendars and set working hours.'],
  ['Share your link', 'Share the page or embed it on your website, and start taking bookings.'],
];

export const INDUSTRIES: { id: string; name: string; icon: LucideIcon; title: string; points: string[] }[] = [
  { id: 'health', name: 'Healthcare', icon: Stethoscope, title: 'Clinics, dental, therapy & vets', points: ['Patient intake forms with consent fields', 'Provider-specific schedules and rooms', 'SMS reminders that cut no-shows', 'Private storage for patient documents'] },
  { id: 'beauty', name: 'Beauty', icon: Scissors, title: 'Salons, spas, barbers & tattoo studios', points: ['Customers pick their favourite stylist', 'Deposits to protect peak-time slots', 'Variable durations and add-ons', 'Gallery and reviews on your page'] },
  { id: 'fitness', name: 'Fitness', icon: Dumbbell, title: 'Gyms, yoga, Pilates & personal training', points: ['Group classes with seat limits', 'Class packs and monthly memberships', 'Fair cancellation windows', 'Recurring session patterns'] },
  { id: 'education', name: 'Education', icon: GraduationCap, title: 'Tutoring, classes & parent meetings', points: ['Multi-language booking pages', 'Online sessions via Zoom or Meet', 'Term-based session packages', 'Collective parent-teacher slots'] },
  { id: 'recruiting', name: 'Recruitment', icon: Briefcase, title: 'Candidate interviews', points: ['Round-robin across recruiters', 'Routing forms to qualify candidates', 'Collective panel interviews', 'HubSpot and Pipedrive sync'] },
  { id: 'services', name: 'Services', icon: House, title: 'Consulting & home services', points: ['Paid consultations upfront', 'Travel buffers between jobs', 'Customer address collection', 'Invoices generated automatically'] },
];

export const PLANS = [
  { name: 'Starter', price: 0, unit: '', desc: 'For individuals getting started.', features: ['1 booking page', 'Unlimited bookings', 'Up to 3 services', 'Email confirmations', 'Google Calendar sync'], cta: 'Get started', featured: false },
  { name: 'Pro', price: 19, unit: '', desc: 'For businesses that take payments.', features: ['Everything in Starter', 'Unlimited services', 'Payments & invoices', 'SMS & WhatsApp reminders', 'Packages & subscriptions', 'Remove Slotra branding'], cta: 'Start 14-day trial', featured: true },
  { name: 'Teams', price: 39, unit: ' / seat', desc: 'For teams that share scheduling.', features: ['Everything in Pro', 'Round-robin & collective', 'Roles & permissions', 'Workflows & webhooks', 'REST API access', 'Custom domain & SSO'], cta: 'Contact sales', featured: false },
];

export const TESTIMONIALS = [
  ['No-shows at our clinic dropped by more than half in the first month. The SMS reminders alone pay for it.', 'Priya Nair', 'Smile Dental Studio'],
  ['Round-robin spreads interviews evenly across our eight recruiters. Candidates book themselves now, with no back-and-forth emails.', 'Daniel Ortiz', 'TalentBridge Recruiting'],
  ['Class packs and monthly memberships run themselves. Members love being able to reschedule from the portal.', 'Sofia Lindqvist', 'Flow Yoga Collective'],
];

export const FAQS = [
  ['How does Slotra prevent double bookings?', 'When a customer confirms, the server checks availability again and locks the slot inside a database transaction. If someone took it a moment earlier, the request is rejected and the customer sees the next free times.'],
  ['Can customers pay when they book?', 'Yes. Connect Stripe, Razorpay or PayPal to take full or partial payments. A booking is only marked as paid after the payment provider confirms it through a verified webhook.'],
  ['How are time zones handled?', 'Visitors see times in their detected time zone and can change it. Every appointment is stored in UTC along with its IANA time-zone identifier.'],
  ['Can I add booking to my own website?', 'Yes. Use an inline calendar, a popup or a floating button, or install the WordPress plugin. You can also send customers to your own page after they book.'],
  ['Is there a customer portal?', 'Customers can sign in, or use a passwordless email link, to view, reschedule or cancel appointments, check package balances and download invoices.'],
];
