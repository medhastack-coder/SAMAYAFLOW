// Customer portal: appointments, packages, payments, files, profile
(function () {
  const { $, $$, toast, openLayer, closeLayers, avatar } = UI;
  const day = (n, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d; };
  const fTime = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const fDate = (d, o = { weekday: 'short', month: 'short', day: 'numeric' }) => d.toLocaleDateString([], o);

  const appts = [
    { id: 'AUR-7KQ2', service: 'Deep Tissue Massage', provider: 'Maya Chen', start: day(2, 10, 30), dur: 60, price: 95, status: 'confirmed', location: 'Studio · 221 Harbor St', icon: 'hand' },
    { id: 'AUR-9PL1', service: 'Sunrise Yoga Flow', provider: 'Ana Souza', start: day(5, 7), dur: 60, price: 0, pkg: true, status: 'confirmed', location: 'Studio A', icon: 'sun' },
    { id: 'AUR-3MX8', service: 'Physiotherapy Assessment', provider: 'Liam Carter', start: day(9, 15), dur: 45, price: 120, status: 'pending', location: 'Studio · Room 2', icon: 'activity' },
    { id: 'AUR-1AB4', service: 'Signature Facial', provider: 'Noah Kim', start: day(-6, 11), dur: 50, price: 85, status: 'completed', location: 'Studio', icon: 'sparkles' },
    { id: 'AUR-5TT0', service: 'Sunrise Yoga Flow', provider: 'Ana Souza', start: day(-12, 7), dur: 60, price: 0, pkg: true, status: 'completed', location: 'Studio A', icon: 'sun' },
    { id: 'AUR-8HG3', service: 'Virtual Wellness Consult', provider: 'Maya Chen', start: day(-20, 16), dur: 20, price: 0, status: 'completed', location: 'Google Meet', icon: 'video' },
    { id: 'AUR-2CC9', service: 'Deep Tissue Massage', provider: 'Maya Chen', start: day(-27, 18), dur: 60, price: 95, status: 'cancelled', location: 'Studio', icon: 'hand' },
  ];
  const TABS = [['home', 'Overview', 'house'], ['appointments', 'Appointments', 'calendar'], ['packages', 'Packages', 'package'], ['payments', 'Payments', 'receipt'], ['files', 'Files', 'folder'], ['profile', 'Profile', 'user']];
  let tab = 'home', apptFilter = 'upcoming', resTarget = null, resPick = null, cdTimer;

  const status = (s) => `<span class="status status-${s} capitalize">${s}</span>`;
  const isUpcoming = (a) => a.start > new Date() && a.status !== 'cancelled';
  const nextAppt = () => appts.filter(isUpcoming).sort((a, b) => a.start - b.start)[0];

  const apptCard = (a) => {
    const hoursAway = (a.start - new Date()) / 36e5;
    const actions = isUpcoming(a)
      ? `<button data-res="${a.id}" class="btn btn-outline btn-sm"><i data-lucide="calendar-clock"></i>Reschedule</button>
         <button data-cancel="${a.id}" class="btn btn-ghost btn-sm text-destructive" ${hoursAway < 24 ? 'disabled title="Cancellation closes 24 hours before"' : ''}>Cancel</button>`
      : a.status === 'completed' ? `<a href="booking.html" class="btn btn-outline btn-sm"><i data-lucide="repeat"></i>Book again</a><button class="btn btn-ghost btn-sm" onclick="UI.toast('Thanks for your feedback!','info')"><i data-lucide="star"></i>Rate</button>` : '';
    return `<div class="card fade-in"><div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div class="flex w-14 shrink-0 flex-col items-center rounded-md border py-1.5"><span class="text-[11px] uppercase text-muted-foreground">${fDate(a.start, { month: 'short' })}</span><span class="text-xl font-bold leading-tight">${a.start.getDate()}</span></div>
      <div class="flex-1 min-w-0"><div class="flex flex-wrap items-center gap-2"><p class="font-semibold">${a.service}</p>${status(a.status)}${a.pkg ? '<span class="badge badge-secondary font-medium">Package credit</span>' : ''}</div>
        <p class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"><span class="flex items-center gap-1.5"><i data-lucide="clock" class="h-3.5 w-3.5"></i>${fDate(a.start)} · ${fTime(a.start)} (${a.dur} min)</span><span class="flex items-center gap-1.5"><i data-lucide="user" class="h-3.5 w-3.5"></i>${a.provider}</span><span class="flex items-center gap-1.5"><i data-lucide="${a.location.includes('Meet') ? 'video' : 'map-pin'}" class="h-3.5 w-3.5"></i>${a.location}</span></p></div>
      <div class="flex shrink-0 gap-2">${actions}</div></div></div>`;
  };

  const V = {
    home: () => {
      const next = nextAppt();
      return `<div class="fade-in">
        <h1 class="text-2xl font-bold tracking-tight">Hi Jordan</h1><p class="text-sm text-muted-foreground">Here's what's coming up at Aura Wellness.</p>
        ${next ? `<div class="card mt-6"><div class="grid gap-6 p-6 md:grid-cols-2 md:items-center">
          <div><p class="text-sm text-muted-foreground">Next appointment</p><h2 class="mt-1 text-2xl font-bold tracking-tight">${next.service}</h2>
            <p class="mt-3 flex items-center gap-2 text-sm"><i data-lucide="calendar" class="h-4 w-4 text-muted-foreground"></i>${fDate(next.start, { weekday: 'long', month: 'long', day: 'numeric' })} at ${fTime(next.start)}</p>
            <p class="mt-1 flex items-center gap-2 text-sm">${avatar(next.provider, 'h-5 w-5 text-[9px]')}with ${next.provider} · ${next.location}</p>
            <div class="mt-5 flex flex-wrap gap-2"><button data-res="${next.id}" class="btn btn-sm"><i data-lucide="calendar-clock"></i>Reschedule</button><button class="btn btn-outline btn-sm" onclick="UI.toast('Opening directions…','info')"><i data-lucide="navigation"></i>Directions</button></div></div>
          <div class="grid grid-cols-4 gap-2 text-center" id="countdown">${['Days', 'Hours', 'Min', 'Sec'].map((l) => `<div class="rounded-lg border bg-muted/40 py-3"><p class="text-2xl font-bold tabular-nums" data-cd="${l}">00</p><p class="text-[11px] text-muted-foreground">${l}</p></div>`).join('')}</div>
        </div></div>` : ''}
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">Yoga pack</p><i data-lucide="package" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold">6 <span class="text-sm font-normal text-muted-foreground">of 10 left</span></p><div class="progress mt-3"><div style="width:60%"></div></div></div></div>
          <div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">Membership</p><i data-lucide="repeat" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-lg font-semibold">Monthly Massage Club</p><p class="text-xs text-muted-foreground">Renews Nov 28 · $85/month</p></div></div>
          <div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">Visits this year</p><i data-lucide="sparkles" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold">14</p><p class="text-xs text-muted-foreground">2 more for a free facial</p></div></div>
        </div>
        <div class="mt-8 flex items-center justify-between"><h3 class="font-semibold">Upcoming</h3><button data-tab="appointments" class="btn btn-ghost btn-sm">View all</button></div>
        <div class="mt-3 space-y-3">${appts.filter(isUpcoming).map(apptCard).join('')}</div></div>`;
    },
    appointments: () => {
      const f = { upcoming: isUpcoming, past: (a) => a.start <= new Date() && a.status !== 'cancelled', cancelled: (a) => a.status === 'cancelled' };
      const list = appts.filter(f[apptFilter]).sort((a, b) => (apptFilter === 'upcoming' ? a.start - b.start : b.start - a.start));
      return `<div class="fade-in"><div class="flex flex-wrap items-center justify-between gap-4"><h1 class="text-2xl font-bold tracking-tight">Appointments</h1>
        <div class="tabs-list">${['upcoming', 'past', 'cancelled'].map((k) => `<button data-af="${k}" class="tabs-trigger capitalize" data-state="${apptFilter === k ? 'active' : ''}">${k}<span class="text-xs text-muted-foreground">${appts.filter(f[k]).length}</span></button>`).join('')}</div></div>
        <div class="mt-6 space-y-3">${list.length ? list.map(apptCard).join('') : '<div class="card p-12 text-center text-sm text-muted-foreground">Nothing here yet</div>'}</div></div>`;
    },
    packages: () => `<div class="fade-in"><h1 class="text-2xl font-bold tracking-tight">Packages & subscriptions</h1>
      <div class="mt-6 grid gap-4 md:grid-cols-2">
        <div class="card"><div class="card-header"><div class="flex items-start justify-between"><div><p class="card-title">10-Class Yoga Pack</p><p class="card-description mt-1.5">Bought Sep 14, 2026 · Expires Mar 14, 2027</p></div><span class="badge badge-secondary">Package</span></div></div>
          <div class="card-content"><div class="grid grid-cols-10 gap-1.5">${Array.from({ length: 10 }, (_, i) => `<span class="aspect-square rounded-sm ${i < 4 ? 'bg-muted' : 'bg-primary'}"></span>`).join('')}</div><p class="mt-3 text-sm"><b>6 sessions</b> <span class="text-muted-foreground">left · 4 used</span></p></div>
          <div class="card-footer"><a href="booking.html?service=s4" class="btn btn-sm">Book a class with a credit</a></div></div>
        <div class="card"><div class="card-header"><div class="flex items-start justify-between"><div><p class="card-title">Monthly Massage Club</p><p class="card-description mt-1.5">One massage a month and 10% off add-ons</p></div><span class="status status-active">Active</span></div></div>
          <div class="card-content grid grid-cols-3 gap-2 text-center text-sm">${[['$85', 'per month'], ['Nov 28', 'next renewal'], ['1', 'credit left']].map(([v, l]) => `<div class="rounded-lg border py-3"><p class="font-semibold">${v}</p><p class="text-xs text-muted-foreground">${l}</p></div>`).join('')}</div>
          <div class="card-footer gap-2"><button class="btn btn-outline btn-sm flex-1" onclick="UI.toast('Payment method updated','info')">Update card</button><button class="btn btn-ghost btn-sm text-destructive" onclick="confirm('Cancel at the end of this billing period?') && UI.toast('Your subscription will end on Nov 28','warn')">Cancel subscription</button></div></div>
      </div></div>`,
    payments: () => `<div class="fade-in"><h1 class="text-2xl font-bold tracking-tight">Payments & invoices</h1>
      <div class="card mt-6 overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[620px]"><thead><tr><th>Invoice</th><th>Description</th><th>Date</th><th class="text-right">Amount</th><th>Status</th><th></th></tr></thead><tbody>
        ${[['INV-2041', 'Monthly Massage Club', 'Oct 28, 2026', 85, 'paid'], ['INV-2017', 'Signature Facial', 'Oct 25, 2026', 85, 'paid'], ['INV-1988', '10-Class Yoga Pack', 'Sep 14, 2026', 180, 'paid'], ['INV-1960', 'Deep Tissue Massage', 'Oct 4, 2026', 95, 'refunded'], ['INV-1932', 'Monthly Massage Club', 'Sep 28, 2026', 85, 'paid']].map(([n, d, dt, a, s]) => `<tr><td class="font-mono text-xs">${n}</td><td>${d}</td><td class="text-muted-foreground">${dt}</td><td class="text-right font-medium tabular-nums">$${a}</td><td>${status(s)}</td><td class="text-right"><button class="btn btn-ghost btn-icon btn-sm" onclick="UI.toast('${n}.pdf downloaded','info')" aria-label="Download"><i data-lucide="download"></i></button></td></tr>`).join('')}
      </tbody></table></div></div><p class="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><i data-lucide="lock" class="h-3.5 w-3.5"></i>Card payments are handled by Stripe. Your card details are never stored here.</p></div>`,
    files: () => `<div class="fade-in"><h1 class="text-2xl font-bold tracking-tight">Shared files & notes</h1>
      <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${[['Home exercise plan.pdf', 'Liam Carter', '1.2 MB'], ['Intake form (signed).pdf', 'You', '240 KB'], ['Skincare routine.pdf', 'Noah Kim', '680 KB']].map(([n, by, sz]) => `<div class="card"><div class="card-header flex-row items-center gap-3 space-y-0"><span class="flex h-10 w-10 items-center justify-center rounded-md border"><i data-lucide="file-text" class="h-5 w-5"></i></span><div class="min-w-0"><p class="truncate text-sm font-medium">${n}</p><p class="text-xs text-muted-foreground">${by} · ${sz}</p></div></div><div class="card-footer"><button class="btn btn-outline btn-sm w-full" onclick="UI.toast('Secure download started','info')"><i data-lucide="download"></i>Download</button></div></div>`).join('')}</div>
      <div class="card mt-4"><div class="card-header"><p class="card-title flex items-center gap-2"><i data-lucide="sticky-note" class="h-4 w-4"></i>Note from Maya</p><p class="card-description">Drink plenty of water before Thursday's session, and do the shoulder stretches twice a day.</p></div></div></div>`,
    profile: () => `<div class="fade-in max-w-2xl"><h1 class="text-2xl font-bold tracking-tight">Profile</h1><p class="text-sm text-muted-foreground">Your contact details and reminder preferences.</p>
      <form class="card mt-6" onsubmit="event.preventDefault();UI.toast('Profile saved')"><div class="card-content !pt-6 grid gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2 flex items-center gap-4"><span class="avatar h-14 w-14 text-lg">JL</span><button type="button" class="btn btn-outline btn-sm">Change photo</button></div>
        ${[['Full name', 'Jordan Lee'], ['Email', 'jordan.lee@mail.com'], ['Phone', '+1 415 555 0134']].map(([l, v]) => `<div class="grid gap-2"><label class="label">${l}</label><input class="input" value="${v}"></div>`).join('')}
        <div class="grid gap-2"><label class="label">Time zone</label><select class="select"><option>${Intl.DateTimeFormat().resolvedOptions().timeZone}</option><option>America/Los_Angeles</option><option>UTC</option></select></div>
        <div class="sm:col-span-2 separator"></div>
        ${[['Email reminders', true], ['SMS reminders', true], ['WhatsApp reminders', false], ['Marketing emails', false]].map(([l, on]) => `<label class="flex items-center justify-between rounded-lg border px-4 py-3"><span class="text-sm font-medium">${l}</span><span class="switch"><input type="checkbox" ${on ? 'checked' : ''}><span></span></span></label>`).join('')}
      </div><div class="card-footer justify-between"><button type="button" class="btn btn-ghost btn-sm text-destructive" onclick="UI.toast('Your data deletion request was sent to the business','warn')">Request data deletion</button><button class="btn">Save</button></div></form></div>`,
  };

  function render() {
    $('#tabs').innerHTML = TABS.map(([id, l, ic]) => `<button data-tab="${id}" class="tabs-trigger" data-state="${tab === id ? 'active' : ''}"><i data-lucide="${ic}"></i><span class="hidden sm:inline">${l}</span></button>`).join('');
    $('#portal-view').innerHTML = V[tab]();
    lucide.createIcons();
    clearInterval(cdTimer);
    const next = nextAppt();
    if ($('#countdown') && next) {
      const tick = () => {
        const s = Math.max(0, Math.floor((next.start - new Date()) / 1000));
        const vals = { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Min: Math.floor((s % 3600) / 60), Sec: s % 60 };
        Object.entries(vals).forEach(([k, v]) => ($(`[data-cd="${k}"]`).textContent = String(v).padStart(2, '0')));
      };
      tick(); cdTimer = setInterval(tick, 1000);
    }
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; render(); window.scrollTo({ top: 0 }); }
    const af = e.target.closest('[data-af]'); if (af) { apptFilter = af.dataset.af; render(); }
    const c = e.target.closest('[data-cancel]');
    if (c) { const a = appts.find((x) => x.id === c.dataset.cancel); if (confirm(`Cancel ${a.service} on ${fDate(a.start)}?`)) { a.status = 'cancelled'; toast(a.price ? 'Cancelled. Your refund will arrive within 5–7 days.' : 'Appointment cancelled', 'info'); render(); } }
    const r = e.target.closest('[data-res]'); if (r) openResched(r.dataset.res);
  });

  function openResched(id) {
    resTarget = appts.find((a) => a.id === id); resPick = null;
    $('#rs-service').textContent = `${resTarget.service} with ${resTarget.provider}. Currently ${fDate(resTarget.start)} at ${fTime(resTarget.start)}.`;
    const days = Array.from({ length: 10 }, (_, i) => day(i + 1, 0)).filter((d) => d.getDay() !== 0);
    let sel = days[0];
    const draw = () => {
      $('#rs-days').innerHTML = days.map((d) => `<button data-d="${d.getTime()}" class="btn ${d === sel ? '' : 'btn-outline'} !h-auto shrink-0 flex-col !gap-0 py-2 w-14"><span class="text-[11px] font-normal opacity-70">${fDate(d, { weekday: 'short' })}</span><span class="text-base font-semibold">${d.getDate()}</span></button>`).join('');
      $('#rs-slots').innerHTML = [9, 10, 11, 12, 14, 15, 16, 17].map((h, i) => { const t = new Date(sel); t.setHours(h, i % 2 ? 30 : 0); const taken = (sel.getDate() * h) % 5 === 0; return `<button data-t="${t.getTime()}" class="slot ${resPick === t.getTime() ? 'selected' : ''}" ${taken ? 'disabled' : ''}>${fTime(t)}</button>`; }).join('');
    };
    $('#rs-days').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { sel = days.find((d) => d.getTime() === +b.dataset.d); resPick = null; $('#rs-confirm').disabled = true; draw(); } };
    $('#rs-slots').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { resPick = +b.dataset.t; $('#rs-confirm').disabled = false; draw(); } };
    draw(); $('#rs-confirm').disabled = true;
    openLayer('resched-modal');
  }
  $('#rs-confirm').addEventListener('click', () => {
    resTarget.start = new Date(resPick);
    closeLayers(); toast(`Moved to ${fDate(resTarget.start)} at ${fTime(resTarget.start)}. A confirmation was emailed to you.`); render();
  });

  const enter = () => { sessionStorage.setItem('portal', '1'); $('#gate').classList.add('hidden'); $('#app').classList.remove('hidden'); render(); };
  $('#magic-form').addEventListener('submit', (e) => { e.preventDefault(); $('#magic-sent').classList.remove('hidden'); });
  $('#demo-enter').addEventListener('click', enter);
  if (sessionStorage.getItem('portal') || location.hash === '#demo') enter();

  lucide.createIcons();
})();
