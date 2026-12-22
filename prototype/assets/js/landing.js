// Landing page: features, industries tabs, pricing toggle, FAQ
(function () {
  const { $, $$ } = UI;

  $('#hero-bars').innerHTML = [40, 62, 48, 75, 58, 88, 70, 95, 82, 100, 78, 92].map((h) =>
    `<span class="flex-1 rounded-sm bg-primary/90" style="height:${h}%"></span>`).join('');

  $('#logos').innerHTML = ['Google Calendar', 'Outlook', 'Zoom', 'Google Meet', 'Stripe', 'Razorpay', 'PayPal', 'HubSpot', 'Zapier', 'WhatsApp', 'WordPress']
    .map((l) => `<span>${l}</span>`).join('');

  const features = [
    ['calendar-range', 'Smart availability', 'Working hours, split shifts, holidays, buffers and calendar conflicts combined into the slots that are actually free.'],
    ['shield-check', 'No double bookings', 'Every slot is checked again on the server and locked inside a transaction before it is confirmed.'],
    ['credit-card', 'Payments & packages', 'Take deposits or full payment with Stripe, Razorpay or PayPal. Sell session packs and memberships.'],
    ['users', 'Teams & round-robin', 'Assign services to staff, share the load fairly, run collective meetings or let customers choose.'],
    ['bell-ring', 'Reminders & workflows', 'Automatic email, SMS and WhatsApp messages, follow-ups and webhooks when bookings change.'],
    ['globe', 'Branded booking pages', 'Your logo, colours, gallery and FAQs. Embed inline, as a popup or as a floating button.'],
    ['contact', 'Customer CRM', 'Profiles, booking history, notes, files, package balances and communication history.'],
    ['languages', 'Languages & time zones', 'Visitors see times in their own zone. Appointments are stored in UTC with the IANA zone.'],
    ['bar-chart-3', 'Reports & analytics', 'Revenue, conversion, no-shows, UTM sources and staff performance, exportable to CSV.'],
  ];
  $('#feature-grid').innerHTML = features.map(([ic, t, d]) => `
    <div class="card p-6 reveal hover:shadow-md transition-shadow">
      <span class="flex h-10 w-10 items-center justify-center rounded-lg border bg-background"><i data-lucide="${ic}" class="h-5 w-5"></i></span>
      <h3 class="mt-4 font-semibold">${t}</h3>
      <p class="mt-2 text-sm text-muted-foreground leading-relaxed">${d}</p>
    </div>`).join('');

  const industries = [
    ['Healthcare', 'stethoscope', 'Clinics, dental, therapy & vets', ['Patient intake forms with consent fields', 'Provider-specific schedules and rooms', 'SMS reminders that cut no-shows', 'Private storage for patient documents']],
    ['Beauty', 'scissors', 'Salons, spas, barbers & tattoo studios', ['Customers pick their favourite stylist', 'Deposits to protect peak-time slots', 'Variable durations and add-ons', 'Gallery and reviews on your page']],
    ['Fitness', 'dumbbell', 'Gyms, yoga, Pilates & personal training', ['Group classes with seat limits', 'Class packs and monthly memberships', 'Fair cancellation windows', 'Recurring session patterns']],
    ['Education', 'graduation-cap', 'Tutoring, classes & parent meetings', ['Multi-language booking pages', 'Online sessions via Zoom or Meet', 'Term-based session packages', 'Collective parent-teacher slots']],
    ['Recruitment', 'briefcase', 'Candidate interviews', ['Round-robin across recruiters', 'Routing forms to qualify candidates', 'Collective panel interviews', 'HubSpot and Pipedrive sync']],
    ['Services', 'home', 'Consulting & home services', ['Paid consultations upfront', 'Travel buffers between jobs', 'Customer address collection', 'Invoices generated automatically']],
  ];
  function renderIndustry(i) {
    $$('#industry-tabs button').forEach((b, j) => (b.dataset.state = i === j ? 'active' : ''));
    const [name, icon, title, points] = industries[i];
    $('#industry-panel').innerHTML = `<div class="card fade-in"><div class="card-header flex-row items-center gap-4 space-y-0">
      <span class="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0"><i data-lucide="${icon}" class="h-6 w-6"></i></span>
      <div><p class="card-title text-lg">${title}</p><p class="card-description mt-1.5">How ${name.toLowerCase()} businesses use Slotra</p></div></div>
      <div class="card-content grid sm:grid-cols-2 gap-3">${points.map((p) => `<div class="flex items-start gap-3 rounded-lg border p-3 text-sm"><i data-lucide="check" class="h-4 w-4 mt-0.5 shrink-0"></i>${p}</div>`).join('')}</div>
      <div class="card-footer"><a href="booking.html" class="btn btn-link">See a sample booking page →</a></div></div>`;
    lucide.createIcons();
  }
  $('#industry-tabs').innerHTML = industries.map(([n, ic]) => `<button class="tabs-trigger"><i data-lucide="${ic}"></i>${n}</button>`).join('');
  $$('#industry-tabs button').forEach((b, i) => b.addEventListener('click', () => renderIndustry(i)));
  renderIndustry(0);

  const plans = [
    { name: 'Starter', price: 0, desc: 'For individuals getting started.', features: ['1 booking page', 'Unlimited bookings', 'Up to 3 services', 'Email confirmations', 'Google Calendar sync'], cta: 'Get started' },
    { name: 'Pro', price: 19, desc: 'For businesses that take payments.', features: ['Everything in Starter', 'Unlimited services', 'Payments & invoices', 'SMS & WhatsApp reminders', 'Packages & subscriptions', 'Remove Slotra branding'], cta: 'Start 14-day trial', featured: true },
    { name: 'Teams', price: 39, unit: ' / seat', desc: 'For teams that share scheduling.', features: ['Everything in Pro', 'Round-robin & collective', 'Roles & permissions', 'Workflows & webhooks', 'REST API access', 'Custom domain & SSO'], cta: 'Contact sales' },
  ];
  let cycle = 'monthly';
  function renderPricing() {
    $('#pricing-cards').innerHTML = plans.map((p) => {
      const price = cycle === 'yearly' ? Math.round(p.price * 0.8) : p.price;
      return `<div class="card flex flex-col ${p.featured ? 'border-primary shadow-lg ring-1 ring-primary' : ''}">
        <div class="card-header"><div class="flex items-center justify-between"><p class="card-title">${p.name}</p>${p.featured ? '<span class="badge">Popular</span>' : ''}</div><p class="card-description">${p.desc}</p></div>
        <div class="card-content flex-1"><p class="flex items-baseline gap-1"><span class="text-4xl font-bold tracking-tight">$${price}</span><span class="text-sm text-muted-foreground">${p.unit || ''} / month</span></p>
          <p class="text-xs text-muted-foreground h-4 mt-1">${cycle === 'yearly' && p.price ? 'Billed annually' : ''}</p>
          <ul class="mt-6 space-y-2.5 text-sm">${p.features.map((f) => `<li class="flex items-center gap-2"><i data-lucide="check" class="h-4 w-4 text-muted-foreground"></i>${f}</li>`).join('')}</ul></div>
        <div class="card-footer"><a href="auth.html#register" class="btn ${p.featured ? '' : 'btn-outline'} w-full">${p.cta}</a></div></div>`;
    }).join('');
    lucide.createIcons();
  }
  $$('#billing button').forEach((b) => b.addEventListener('click', () => {
    cycle = b.dataset.cycle;
    $$('#billing button').forEach((x) => (x.dataset.state = x === b ? 'active' : ''));
    renderPricing();
  }));
  renderPricing();

  const faqs = [
    ['How does Slotra prevent double bookings?', 'When a customer confirms, the server checks availability again and locks the slot inside a database transaction. If someone took it a moment earlier, the request is rejected and the customer sees the next free times.'],
    ['Can customers pay when they book?', 'Yes. Connect Stripe, Razorpay or PayPal to take full or partial payments. A booking is only marked as paid after the payment provider confirms it through a verified webhook.'],
    ['How are time zones handled?', 'Visitors see times in their detected time zone and can change it. Every appointment is stored in UTC along with its IANA time-zone identifier.'],
    ['Can I add booking to my own website?', 'Yes. Use an inline calendar, a popup or a floating button, or install the WordPress plugin. You can also send customers to your own page after they book.'],
    ['Is there a customer portal?', 'Customers can sign in, or use a passwordless email link, to view, reschedule or cancel appointments, check package balances and download invoices.'],
  ];
  $('#faq-list').innerHTML = faqs.map(([q, a]) => `<details><summary>${q}<i data-lucide="chevron-down"></i></summary><div>${a}</div></details>`).join('');

  lucide.createIcons();
  UI.initReveal();
})();
