// Public booking flow: service → provider → date/time → details → payment → confirmation
(function () {
  const { $, $$, toast, avatar } = UI;

  const services = [
    { id: 's1', name: 'Deep Tissue Massage', desc: 'Firm pressure for chronic muscle tension.', durations: [60, 90], price: { 60: 95, 90: 130 }, type: 'in-person', icon: 'hand' },
    { id: 's2', name: 'Physiotherapy Assessment', desc: 'Movement screening and a treatment plan.', durations: [45], price: { 45: 120 }, type: 'in-person', icon: 'activity' },
    { id: 's3', name: 'Virtual Wellness Consult', desc: 'A free 20-minute video call to plan your care.', durations: [20], price: { 20: 0 }, type: 'online', icon: 'video' },
    { id: 's4', name: 'Sunrise Yoga Flow', desc: 'Small-group vinyasa class. Mats provided.', durations: [60], price: { 60: 22 }, type: 'group', capacity: 12, icon: 'sun' },
    { id: 's5', name: 'Signature Facial', desc: 'Cleanse, exfoliation, mask and LED therapy.', durations: [50, 75], price: { 50: 85, 75: 115 }, type: 'in-person', icon: 'sparkles' },
    { id: 's6', name: 'Nutrition Coaching', desc: 'One-to-one dietary planning by phone or video.', durations: [30, 60], price: { 30: 45, 60: 80 }, type: 'online', icon: 'apple' },
  ];
  const providers = [
    { id: 'any', name: 'Any available', role: 'First free provider (round-robin)', services: ['s1', 's2', 's3', 's4', 's5', 's6'] },
    { id: 'p1', name: 'Maya Chen', role: 'Lead Massage Therapist', services: ['s1', 's3', 's5'], rating: 4.9, off: [6] },
    { id: 'p2', name: 'Liam Carter', role: 'Physiotherapist, DPT', services: ['s2', 's3', 's6'], rating: 4.8, off: [3] },
    { id: 'p3', name: 'Ana Souza', role: 'Yoga & Mobility Coach', services: ['s4', 's3'], rating: 5.0, off: [1] },
    { id: 'p4', name: 'Noah Kim', role: 'Esthetician & Nutritionist', services: ['s5', 's6', 's1'], rating: 4.7, off: [5] },
  ];
  const STEPS = ['Service', 'Provider', 'Date & time', 'Details', 'Payment', 'Done'];

  const state = { step: 0, service: null, duration: null, provider: null, date: null, slot: null, hour12: true, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, pay: 'full', gateway: 'Stripe', guests: [], discount: 0 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const calMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let holdInterval = null;

  const money = (n) => (n === 0 ? 'Free' : '$' + (Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 }));
  const price = () => (state.service ? state.service.price[state.duration] : 0);
  const isFree = () => price() === 0;
  const total = () => price() * (1 - state.discount);
  const dueNow = () => (state.pay === 'deposit' && !isFree() ? Math.round(total() * 0.3) : total());
  const fmtTime = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: state.hour12, timeZone: state.tz });
  const fmtDate = (d, o = { weekday: 'long', month: 'long', day: 'numeric' }) => d.toLocaleDateString([], { ...o, timeZone: state.tz });
  const TYPE = { 'in-person': ['map-pin', 'In-person'], online: ['video', 'Online'], group: ['users', 'Group'] };

  // ---------- Stepper ----------
  function renderStepper() {
    $('#stepper').innerHTML = STEPS.map((s, i) => `
      <div class="flex items-center gap-2 ${i < STEPS.length - 1 ? 'flex-1' : ''}">
        <span class="step-dot ${i < state.step ? 'done' : i === state.step ? 'current' : ''}">${i < state.step ? '<i data-lucide="check" class="h-3.5 w-3.5"></i>' : i + 1}</span>
        <span class="hidden md:inline text-sm ${i === state.step ? 'font-medium' : 'text-muted-foreground'}">${s}</span>
        ${i < STEPS.length - 1 ? `<span class="flex-1 h-px ${i < state.step ? 'bg-primary' : 'bg-border'}"></span>` : ''}
      </div>`).join('');
  }

  // ---------- 1. Services ----------
  let filter = 'all';
  function renderServices() {
    $('#service-list').innerHTML = services.filter((s) => filter === 'all' || s.type === filter).map((s) => {
      const sel = state.service?.id === s.id;
      const from = s.price[s.durations[0]];
      return `<div class="option p-4 ${sel ? 'selected' : ''}" data-service="${s.id}" role="button" tabindex="0">
        <div class="flex items-start gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-background"><i data-lucide="${s.icon}" class="h-5 w-5"></i></span>
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2"><p class="font-medium leading-tight">${s.name}</p><p class="text-sm font-semibold whitespace-nowrap">${from === 0 ? 'Free' : 'from $' + from}</p></div>
            <p class="mt-1 text-sm text-muted-foreground">${s.desc}</p>
            <div class="mt-3 flex flex-wrap items-center gap-1.5">
              <span class="badge badge-secondary font-medium"><i data-lucide="${TYPE[s.type][0]}" class="h-3 w-3"></i>${TYPE[s.type][1]}${s.capacity ? ' · ' + s.capacity + ' seats' : ''}</span>
              ${s.durations.map((d) => `<button class="badge ${sel && state.duration === d ? '' : 'badge-outline'} font-medium" data-dur="${d}">${d} min</button>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
    }).join('');
    lucide.createIcons();
  }
  $('#service-list').addEventListener('click', (e) => {
    const card = e.target.closest('[data-service]');
    if (!card) return;
    const s = services.find((x) => x.id === card.dataset.service);
    const dur = e.target.closest('[data-dur]');
    if (state.service?.id !== s.id) Object.assign(state, { provider: null, date: null, slot: null });
    state.service = s;
    state.duration = dur ? +dur.dataset.dur : (s.durations.includes(state.duration) ? state.duration : s.durations[0]);
    renderServices(); update();
  });
  $$('#service-filter button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('#service-filter button').forEach((x) => (x.dataset.state = x === b ? 'active' : ''));
    renderServices();
  }));

  // ---------- 2. Providers ----------
  function renderProviders() {
    $('#provider-list').innerHTML = providers.filter((p) => p.services.includes(state.service.id)).map((p) => `
      <div class="option p-4 flex items-center gap-3 ${state.provider?.id === p.id ? 'selected' : ''}" data-provider="${p.id}" role="button" tabindex="0">
        ${p.id === 'any' ? '<span class="avatar h-10 w-10 bg-primary text-primary-foreground"><i data-lucide="shuffle" class="h-4 w-4"></i></span>' : avatar(p.name, 'h-10 w-10 text-sm')}
        <div class="flex-1 min-w-0"><p class="font-medium">${p.name}</p><p class="text-sm text-muted-foreground truncate">${p.role}</p></div>
        ${p.rating ? `<span class="flex items-center gap-1 text-sm"><i data-lucide="star" class="h-3.5 w-3.5 fill-current text-warning"></i>${p.rating}</span>` : '<span class="badge badge-secondary">Fastest</span>'}
      </div>`).join('');
    lucide.createIcons();
  }
  $('#provider-list').addEventListener('click', (e) => {
    const card = e.target.closest('[data-provider]');
    if (!card) return;
    state.provider = providers.find((p) => p.id === card.dataset.provider);
    state.date = null; state.slot = null;
    renderProviders(); update();
    setTimeout(() => go(1), 200);
  });

  // ---------- 3. Calendar & slots ----------
  const MAX_DAYS = 60;
  const seeded = (n) => { const x = Math.sin(n) * 10000; return x - Math.floor(x); };
  function generateSlots(d) {
    const dow = d.getDay();
    const open = dow === 6 ? 10 : 9, close = dow === 6 ? 16 : 20;
    const step = state.service.type === 'group' ? 120 : 30;
    const minStart = new Date(Date.now() + 2 * 3600e3); // 2-hour minimum notice
    const out = [];
    for (let m = open * 60; m + state.duration <= close * 60; m += step) {
      if (m >= 13 * 60 && m < 14 * 60) continue; // lunch break
      const t = new Date(d); t.setHours(0, m, 0, 0);
      if (t < minStart) continue;
      const seed = d.getDate() * 100 + m + (state.provider?.id.charCodeAt(1) || 0) * 7 + state.service.id.charCodeAt(1);
      out.push({ t, taken: seeded(seed) > 0.68, seats: state.service.capacity ? Math.max(1, Math.floor(seeded(seed + 3) * state.service.capacity)) : null });
    }
    return out;
  }
  function isDayAvailable(d) {
    if (d < today || (d - today) / 864e5 > MAX_DAYS || d.getDay() === 0) return false;
    if (state.provider?.off?.includes(d.getDay())) return false;
    return generateSlots(d).some((s) => !s.taken);
  }
  function renderCalendar() {
    $('#dt-sub').textContent = `${state.service.name} · ${state.duration} min${state.provider && state.provider.id !== 'any' ? ' with ' + state.provider.name : ''}`;
    $('#cal-title').textContent = calMonth.toLocaleDateString([], { month: 'long', year: 'numeric' });
    const offset = (calMonth.getDay() + 6) % 7;
    const days = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate();
    let html = '<span></span>'.repeat(offset);
    for (let i = 1; i <= days; i++) {
      const d = new Date(calMonth.getFullYear(), calMonth.getMonth(), i);
      const ok = isDayAvailable(d);
      const sel = state.date && d.getTime() === state.date.getTime();
      html += `<button class="cal-day ${ok ? 'available' : 'disabled'} ${sel ? 'selected' : ''} ${d.getTime() === today.getTime() ? 'today' : ''}" ${ok ? `data-day="${d.getTime()}"` : 'disabled'}>${i}</button>`;
    }
    $('#cal-grid').innerHTML = html;
    $('#cal-prev').disabled = calMonth <= new Date(today.getFullYear(), today.getMonth(), 1);
  }
  function renderSlots() {
    if (!state.date) {
      $('#slot-date').textContent = 'Pick a date';
      $('#slot-groups').innerHTML = '<div class="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground"><i data-lucide="calendar-search" class="mx-auto mb-2 h-6 w-6"></i>Available times will appear here</div>';
      return lucide.createIcons();
    }
    $('#slot-date').textContent = fmtDate(state.date);
    const groups = { Morning: [], Afternoon: [], Evening: [] };
    generateSlots(state.date).forEach((s) => { const h = s.t.getHours(); groups[h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'].push(s); });
    $('#slot-groups').innerHTML = Object.entries(groups).filter(([, v]) => v.length).map(([k, v]) => `
      <div><p class="mb-2 text-xs font-medium text-muted-foreground">${k}</p>
      <div class="grid grid-cols-3 gap-2">${v.map((s) => `<button class="slot ${state.slot?.getTime() === s.t.getTime() ? 'selected' : ''}" ${s.taken ? 'disabled' : `data-slot="${s.t.getTime()}"`}>${fmtTime(s.t)}${s.seats ? `<span class="block text-[10px] font-normal opacity-70 -mt-0.5">${state.service.capacity - s.seats} left</span>` : ''}</button>`).join('')}</div></div>`).join('');
    $$('#slot-groups .slot').forEach((b) => { if (b.querySelector('span')) b.classList.add('!h-11'); });
  }
  $('#cal-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    state.date = new Date(+b.dataset.day); state.slot = null;
    renderCalendar(); renderSlots(); update();
  });
  $('#slot-groups').addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]'); if (!b) return;
    state.slot = new Date(+b.dataset.slot);
    renderSlots(); update();
  });
  $('#cal-prev').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar(); });
  $('#cal-next').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar(); });
  const zones = [...new Set([state.tz, 'America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney', 'UTC'])];
  $('#tz').innerHTML = zones.map((z) => `<option value="${z}">${z.replace(/_/g, ' ')}</option>`).join('');
  $('#tz').addEventListener('change', (e) => { state.tz = e.target.value; renderSlots(); renderSummary(); });
  $$('#clock-fmt button').forEach((b) => b.addEventListener('click', () => {
    state.hour12 = b.dataset.h === '12';
    $$('#clock-fmt button').forEach((x) => (x.dataset.state = x === b ? 'active' : ''));
    renderSlots(); renderSummary();
  }));

  // ---------- 4. Details ----------
  function renderGuests() {
    $('#guest-list').innerHTML = state.guests.map((g, i) => `<span class="badge badge-secondary font-medium">${g}<button data-rm="${i}" class="ml-0.5 opacity-60 hover:opacity-100" aria-label="Remove">×</button></span>`).join('');
  }
  $('#add-guest').addEventListener('click', () => {
    const v = $('#guest-input').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) return toast('Enter a valid guest email', 'error');
    if (state.guests.length >= 3) return toast('You can add up to 3 guests', 'warn');
    state.guests.push(v); $('#guest-input').value = ''; renderGuests();
  });
  $('#guest-list').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { state.guests.splice(+b.dataset.rm, 1); renderGuests(); } });
  $('#file-input').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) { e.target.value = ''; return toast('That file is larger than 5 MB', 'error'); }
    $('#file-label').innerHTML = `<span class="text-foreground font-medium">${f.name}</span> · ${(f.size / 1024).toFixed(0)} KB`;
  });

  // ---------- 5. Payment ----------
  const payLabel = () => `Pay ${money(dueNow())}`;
  $$('#pay-options [data-pay]').forEach((b) => b.addEventListener('click', () => {
    state.pay = b.dataset.pay;
    $$('#pay-options [data-pay]').forEach((x) => x.classList.toggle('selected', x === b));
    $('#next-btn').innerHTML = `<i data-lucide="lock"></i>${payLabel()}`; lucide.createIcons();
    renderSummary();
  }));
  $$('#gateways [data-g]').forEach((b) => b.addEventListener('click', () => {
    state.gateway = b.dataset.g;
    $$('#gateways [data-g]').forEach((x) => x.classList.toggle('selected', x === b));
    $('#gateway-name').textContent = state.gateway;
  }));
  $('#apply-coupon').addEventListener('click', () => {
    if ($('#coupon').value.trim().toUpperCase() === 'WELCOME10') { state.discount = 0.1; toast('10% discount applied'); }
    else toast('That code isn\'t valid. Try WELCOME10', 'error');
    renderPayment(); renderSummary();
    $('#next-btn').innerHTML = `<i data-lucide="lock"></i>${payLabel()}`; lucide.createIcons();
  });
  function renderPayment() { $('#pay-full').textContent = money(total()); $('#pay-deposit').textContent = money(Math.round(total() * 0.3)); }
  function startHold() {
    clearInterval(holdInterval);
    let secs = 600;
    const tick = () => {
      $('#hold-timer').textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      if (secs-- <= 0) { clearInterval(holdInterval); toast('Your hold expired and the slot was released. Please pick a time again.', 'warn'); state.slot = null; go(2, true); }
    };
    tick(); holdInterval = setInterval(tick, 1000);
  }

  // ---------- Summary ----------
  function renderSummary() {
    const s = state.service;
    if (!s) { $('#summary').innerHTML = '<p class="text-sm text-muted-foreground">Select a service to get started.</p>'; return; }
    const row = (label, val) => `<div class="flex justify-between gap-4 py-2"><span class="text-muted-foreground">${label}</span><span class="text-right font-medium">${val}</span></div>`;
    let html = row('Service', s.name) + row('Duration', state.duration + ' min');
    if (state.provider) html += row('Provider', state.provider.name);
    if (state.slot) html += row('Date', fmtDate(state.slot, { weekday: 'short', month: 'short', day: 'numeric' })) + row('Time', `${fmtTime(state.slot)} – ${fmtTime(new Date(state.slot.getTime() + state.duration * 60e3))}`);
    html += row('Location', s.type === 'online' ? 'Google Meet' : 'Studio');
    if (state.discount) html += row('Discount', '−' + money(price() * state.discount));
    $('#summary').innerHTML = `<div class="text-sm divide-y">${html}</div>
      <div class="separator my-3"></div>
      <div class="flex items-end justify-between"><span class="text-sm text-muted-foreground">${state.pay === 'deposit' && !isFree() ? 'Due today' : 'Total'}</span><span class="text-2xl font-bold tracking-tight">${money(dueNow())}</span></div>
      ${state.slot ? `<p class="mt-2 text-xs text-muted-foreground">Times shown in ${state.tz.replace(/_/g, ' ')}</p>` : ''}`;
  }

  // ---------- Navigation ----------
  const canContinue = () => [!!state.service, !!state.provider, !!state.slot, true, true][state.step];
  function update() { $('#next-btn').disabled = !canContinue(); renderSummary(); }
  function go(dir, absolute = false) {
    let next = absolute ? dir : state.step + dir;
    if (next === 4 && isFree()) next += dir > 0 ? 1 : -1; // free services skip payment
    state.step = next;
    $$('[data-step]').forEach((el) => el.classList.toggle('hidden', +el.dataset.step !== next));
    $('#back-btn').classList.toggle('invisible', next === 0);
    $('#wizard-footer').classList.toggle('hidden', next === 5);
    $('#next-btn').innerHTML = next === 3 ? (isFree() ? 'Confirm booking <i data-lucide="check"></i>' : 'Continue to payment <i data-lucide="arrow-right"></i>') : next === 4 ? `<i data-lucide="lock"></i>${payLabel()}` : 'Continue <i data-lucide="arrow-right"></i>';
    if (next === 1) renderProviders();
    if (next === 2) { renderCalendar(); renderSlots(); }
    if (next === 4) { renderPayment(); startHold(); } else clearInterval(holdInterval);
    if (next === 5) confirmBooking();
    renderStepper(); update(); lucide.createIcons();
    if (window.innerWidth < 1024) $('#stepper').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#next-btn').addEventListener('click', () => {
    if (state.step === 3) {
      let ok = true;
      $$('[required]', $('#details-form')).forEach((i) => { const bad = !i.checkValidity(); i.setAttribute('aria-invalid', bad); if (bad) ok = false; });
      if (!ok) return toast('Please complete the required fields', 'error');
    }
    if (state.step === 4 || (state.step === 3 && isFree())) {
      // The server re-checks the slot inside a locked transaction before confirming
      const btn = $('#next-btn');
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader-circle" class="animate-spin"></i>Confirming…';
      lucide.createIcons();
      setTimeout(() => go(1), 1100);
      return;
    }
    go(1);
  });
  $('#back-btn').addEventListener('click', () => go(-1));

  function confirmBooking() {
    const f = $('#details-form');
    $('#conf-email').textContent = f.email.value;
    $('#conf-ref').textContent = 'AUR-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const end = new Date(state.slot.getTime() + state.duration * 60e3);
    const row = (icon, text) => `<div class="flex items-center gap-3 px-4 py-3"><i data-lucide="${icon}" class="h-4 w-4 text-muted-foreground"></i>${text}</div>`;
    $('#conf-card').innerHTML = row(state.service.icon, `<span class="font-medium">${state.service.name}</span>`) +
      row('user', state.provider.id === 'any' ? 'Maya Chen (assigned automatically)' : state.provider.name) +
      row('calendar', fmtDate(state.slot)) + row('clock', `${fmtTime(state.slot)} – ${fmtTime(end)}`) +
      row('credit-card', isFree() ? 'No payment needed' : `${money(dueNow())} paid with ${state.gateway}`);
    lucide.createIcons();
    window.confetti?.({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ['#171717', '#a3a3a3', '#e5e5e5'] });
  }

  // Reviews carousel
  const reviews = [['The best deep tissue massage I have had, and booking took 30 seconds.', 'Rachel G.'], ['Liam sorted out my shoulder in three sessions. The reminders were really handy.', 'Tom B.'], ['Lovely morning yoga, and the class pack saved me money.', 'Ines M.']];
  let ri = 0;
  const renderReview = () => {
    const [t, n] = reviews[ri++ % reviews.length];
    $('#reviews').innerHTML = `<div class="fade-in"><div class="flex gap-0.5 text-warning">${'<i data-lucide="star" class="h-3.5 w-3.5 fill-current"></i>'.repeat(5)}</div><p class="mt-2 text-sm leading-relaxed">“${t}”</p><p class="mt-2 text-xs text-muted-foreground">${n}</p></div>`;
    lucide.createIcons();
  };
  renderReview(); setInterval(renderReview, 5000);

  // Deep link: booking.html?service=s4
  const pre = services.find((s) => s.id === new URLSearchParams(location.search).get('service'));
  if (pre) { state.service = pre; state.duration = pre.durations[0]; }

  renderServices(); renderStepper(); update(); lucide.createIcons();
})();
