// Demo data for the business dashboard. In production this comes from the PHP REST API.
// Avatars are rendered as initials (UI.avatar), so no external images are needed.
window.DB = (function () {
  const services = [
    { id: 's1', name: 'Deep Tissue Massage', duration: 60, price: 95, type: 'one', location: 'In-person · Studio', color: '#7c4dff', icon: 'hand', bookings: 182, active: true },
    { id: 's2', name: 'Physiotherapy Assessment', duration: 45, price: 120, type: 'one', location: 'In-person · Studio', color: '#14d0e3', icon: 'activity', bookings: 141, active: true },
    { id: 's3', name: 'Virtual Wellness Consult', duration: 20, price: 0, type: 'one', location: 'Google Meet', color: '#34d399', icon: 'video', bookings: 96, active: true },
    { id: 's4', name: 'Sunrise Yoga Flow', duration: 60, price: 22, type: 'group', capacity: 12, location: 'Studio A', color: '#fbbf24', icon: 'sun', bookings: 268, active: true },
    { id: 's5', name: 'Signature Facial', duration: 50, price: 85, type: 'one', location: 'In-person · Studio', color: '#fb7185', icon: 'sparkles', bookings: 117, active: true },
    { id: 's6', name: 'Nutrition Coaching', duration: 30, price: 45, type: 'one', location: 'Zoom', color: '#a3e635', icon: 'apple', bookings: 54, active: false },
  ];

  const team = [
    { id: 'p1', name: 'Maya Chen', role: 'Lead Massage Therapist', email: 'maya@aurawellness.com', services: ['s1', 's3', 's5'], utilization: 86, rating: 4.9, accepting: true, permission: 'Admin' },
    { id: 'p2', name: 'Liam Carter', role: 'Physiotherapist, DPT', email: 'liam@aurawellness.com', services: ['s2', 's3', 's6'], utilization: 74, rating: 4.8, accepting: true, permission: 'Employee' },
    { id: 'p3', name: 'Ana Souza', role: 'Yoga & Mobility Coach', email: 'ana@aurawellness.com', services: ['s4', 's3'], utilization: 92, rating: 5.0, accepting: true, permission: 'Employee' },
    { id: 'p4', name: 'Noah Kim', role: 'Esthetician & Nutritionist', email: 'noah@aurawellness.com', services: ['s5', 's6', 's1'], utilization: 61, rating: 4.7, accepting: false, permission: 'Employee' },
  ];

  const firstNames = ['Emma', 'Jordan', 'Olivia', 'Ethan', 'Sophia', 'Lucas', 'Mia', 'Arjun', 'Chloe', 'Mateo', 'Zara', 'Kenji', 'Isla', 'Omar', 'Leah', 'Ravi', 'Nora', 'Felix', 'Ava', 'Diego'];
  const lastNames = ['Wilson', 'Lee', 'Martin', 'Patel', 'Garcia', 'Brown', 'Nguyen', 'Sharma', 'Dubois', 'Rossi', 'Khan', 'Tanaka', 'Murphy', 'Haddad', 'Cohen', 'Iyer', 'Berg', 'Schmidt', 'Lopez', 'Silva'];
  const sources = ['Booking page', 'Instagram', 'Google', 'Referral', 'WordPress embed', 'Walk-in'];
  const customers = firstNames.map((f, i) => ({
    id: 'c' + (i + 1),
    name: `${f} ${lastNames[i]}`,
    email: `${f.toLowerCase()}.${lastNames[i].toLowerCase()}@mail.com`,
    phone: `+1 415 555 ${String(1000 + i * 37).slice(-4)}`,
    visits: 1 + ((i * 7) % 14),
    spent: 85 + ((i * 131) % 1600),
    source: sources[i % sources.length],
    tags: [['VIP'], ['New'], [], ['Package'], ['Subscriber'], []][i % 6],
    since: new Date(2024, (i * 5) % 12, 1 + (i % 27)),
  }));

  // Bookings spread around the current week so the calendar always looks populated
  const statuses = ['confirmed', 'confirmed', 'confirmed', 'pending', 'completed', 'cancelled', 'noshow', 'confirmed'];
  const bookings = [];
  const now = new Date();
  const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  let seed = 7;
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let d = -14; d < 21; d++) {
    const day = new Date(monday); day.setDate(monday.getDate() + d);
    if (day.getDay() === 0) continue;
    const perDay = 3 + Math.floor(rand() * 4);
    const used = new Set();
    for (let k = 0; k < perDay; k++) {
      const p = team[Math.floor(rand() * team.length)];
      const sId = p.services[Math.floor(rand() * p.services.length)];
      const s = services.find((x) => x.id === sId);
      let hour = 9 + Math.floor(rand() * 10);
      while (used.has(p.id + hour)) hour = 9 + ((hour - 8) % 10);
      used.add(p.id + hour);
      const start = new Date(day); start.setHours(hour, rand() > 0.5 ? 30 : 0);
      const c = customers[Math.floor(rand() * customers.length)];
      let status = statuses[Math.floor(rand() * statuses.length)];
      if (start < now && (status === 'confirmed' || status === 'pending')) status = rand() > 0.15 ? 'completed' : 'noshow';
      if (start > now && (status === 'completed' || status === 'noshow')) status = 'confirmed';
      bookings.push({
        id: 'BK-' + (24100 + bookings.length),
        service: s, provider: p, customer: c, start,
        end: new Date(start.getTime() + s.duration * 60e3),
        status, paid: s.price === 0 ? 'free' : status === 'cancelled' ? 'refunded' : rand() > 0.25 ? 'paid' : 'unpaid',
        amount: s.price,
        notes: rand() > 0.6 ? 'Prefers medium pressure. Allergic to lavender oil.' : '',
        answers: { 'First visit?': rand() > 0.5 ? 'Yes' : 'No', 'Focus areas': ['Neck & shoulders', 'Lower back', 'Stress relief'][Math.floor(rand() * 3)] },
      });
    }
  }
  bookings.sort((a, b) => a.start - b.start);

  const transactions = bookings.filter((b) => b.paid === 'paid' || b.paid === 'refunded').slice(-24).reverse().map((b, i) => ({
    id: 'TXN-' + (88200 + i), booking: b.id, customer: b.customer, amount: b.amount, gateway: ['Stripe', 'Razorpay', 'PayPal'][i % 3],
    status: b.paid === 'refunded' ? 'refunded' : i % 11 === 5 ? 'failed' : 'succeeded', date: b.start,
  }));

  const packages = [
    { name: '10-Class Yoga Pack', sessions: 10, price: 180, validity: '6 months', sold: 64, active: 41 },
    { name: 'Massage Trio', sessions: 3, price: 255, validity: '3 months', sold: 38, active: 22 },
    { name: 'Rehab Programme', sessions: 6, price: 640, validity: '4 months', sold: 19, active: 11 },
  ];
  const subscriptions = [
    { name: 'Unlimited Yoga', price: 129, cycle: 'month', subscribers: 87, mrr: 11223 },
    { name: 'Monthly Massage Club', price: 85, cycle: 'month', subscribers: 52, mrr: 4420 },
    { name: 'Wellness Annual', price: 1490, cycle: 'year', subscribers: 14, mrr: 1738 },
  ];

  const workflows = [
    { id: 'w1', name: '24h appointment reminder', trigger: '24h before appointment', actions: ['Email', 'SMS'], active: true, runs: 1284, success: 99.6 },
    { id: 'w2', name: 'Post-visit feedback request', trigger: '2h after completed', actions: ['Email'], active: true, runs: 811, success: 100 },
    { id: 'w3', name: 'No-show follow-up', trigger: 'Booking marked no-show', actions: ['Email', 'Webhook'], active: true, runs: 47, success: 95.7 },
    { id: 'w4', name: 'WhatsApp confirmation', trigger: 'Booking created', actions: ['WhatsApp'], active: false, runs: 0, success: 0 },
    { id: 'w5', name: 'Payment failed recovery', trigger: 'Payment failed', actions: ['Email', 'SMS'], active: true, runs: 23, success: 91.3 },
  ];

  const integrations = [
    { name: 'Google Calendar', cat: 'Calendars', icon: 'calendar', color: '#4285F4', connected: true },
    { name: 'Microsoft Outlook', cat: 'Calendars', icon: 'mail', color: '#0078D4', connected: false },
    { name: 'Apple Calendar', cat: 'Calendars', icon: 'apple', color: '#e5e7eb', connected: false },
    { name: 'Google Meet', cat: 'Video', icon: 'video', color: '#00AC47', connected: true },
    { name: 'Zoom', cat: 'Video', icon: 'video', color: '#2D8CFF', connected: true },
    { name: 'Microsoft Teams', cat: 'Video', icon: 'users', color: '#6264A7', connected: false },
    { name: 'Stripe', cat: 'Payments', icon: 'credit-card', color: '#635BFF', connected: true },
    { name: 'Razorpay', cat: 'Payments', icon: 'indian-rupee', color: '#3395FF', connected: false },
    { name: 'PayPal', cat: 'Payments', icon: 'wallet', color: '#00457C', connected: true },
    { name: 'HubSpot', cat: 'CRM', icon: 'target', color: '#FF7A59', connected: false },
    { name: 'Pipedrive', cat: 'CRM', icon: 'filter', color: '#26292C', connected: false },
    { name: 'Zapier', cat: 'Automation', icon: 'zap', color: '#FF4F00', connected: true },
    { name: 'Webhooks', cat: 'Automation', icon: 'webhook', color: '#7c4dff', connected: true },
    { name: 'Twilio SMS', cat: 'Messaging', icon: 'message-square', color: '#F22F46', connected: true },
    { name: 'WhatsApp Business', cat: 'Messaging', icon: 'message-circle', color: '#25D366', connected: false },
    { name: 'SMTP Email', cat: 'Messaging', icon: 'send', color: '#14d0e3', connected: true },
    { name: 'Google Tag Manager', cat: 'Analytics', icon: 'tag', color: '#8AB4F8', connected: false },
    { name: 'WordPress', cat: 'Website', icon: 'globe', color: '#21759B', connected: true },
  ];

  const notifications = [
    { icon: 'calendar-plus', color: 'text-emerald-400', text: '<b>Emma Wilson</b> booked Deep Tissue Massage', time: '2 min ago' },
    { icon: 'clock', color: 'text-amber-400', text: '<b>3 bookings</b> are waiting for your approval', time: '18 min ago' },
    { icon: 'credit-card', color: 'text-sky-400', text: 'Payment of <b>$120.00</b> received via Stripe', time: '1 h ago' },
    { icon: 'calendar-x', color: 'text-rose-400', text: '<b>Lucas Brown</b> cancelled tomorrow\'s 10:30', time: '3 h ago' },
    { icon: 'user-plus', color: 'text-brand-300', text: '<b>Noah Kim</b> accepted your workspace invite', time: 'Yesterday' },
  ];

  return { services, team, customers, bookings, transactions, packages, subscriptions, workflows, integrations, notifications, monday };
})();
