// Business dashboard: hash router + view renderers (shadcn/ui styling)
(function () {
  const { $, $$, toast, openLayer, closeLayers, avatar, cssVar } = UI;
  const { services, team, customers, bookings, transactions, packages, subscriptions, workflows, integrations, notifications } = DB;

  // ---------- Helpers ----------
  const LABEL = { confirmed: 'Confirmed', pending: 'Pending', completed: 'Completed', cancelled: 'Cancelled', noshow: 'No-show', rejected: 'Rejected' };
  const status = (s) => `<span class="status status-${s}">${LABEL[s]}</span>`;
  const payStatus = (b) => `<span class="status status-${b.paid}">${b.paid === 'free' ? 'Free' : money(b.amount) + ' · ' + b.paid}</span>`;
  const money = (n) => '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const fTime = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const fDate = (d, o = { month: 'short', day: 'numeric' }) => d.toLocaleDateString([], o);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const btn = (label, icon, attrs = '', variant = 'outline') => `<button ${attrs} class="btn ${variant ? 'btn-' + variant : ''} btn-sm">${icon ? `<i data-lucide="${icon}"></i>` : ''}${label}</button>`;
  const pageHeader = (title, desc, actions = '') => `<div class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 class="text-2xl font-bold tracking-tight">${title}</h1><p class="text-sm text-muted-foreground">${desc}</p></div><div class="flex flex-wrap items-center gap-2">${actions}</div></div>`;
  const cardHead = (title, desc = '', right = '') => `<div class="card-header flex-row items-start justify-between gap-4 space-y-0"><div class="space-y-1.5"><p class="card-title">${title}</p>${desc ? `<p class="card-description">${desc}</p>` : ''}</div>${right}</div>`;
  const empty = (icon, text) => `<div class="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><i data-lucide="${icon}" class="h-6 w-6"></i>${text}</div>`;
  const eventStyle = (c) => `background:color-mix(in srgb, ${c} 14%, hsl(var(--background)));border-color:${c}`;

  let charts = [];
  const destroyCharts = () => { charts.forEach((c) => c.destroy()); charts = []; };
  function chartTheme() {
    Chart.defaults.font.family = 'Geist, Inter, sans-serif';
    Chart.defaults.color = cssVar('muted-foreground');
    Chart.defaults.borderColor = cssVar('border');
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.tooltip.backgroundColor = cssVar('popover');
    Chart.defaults.plugins.tooltip.titleColor = cssVar('popover-foreground');
    Chart.defaults.plugins.tooltip.bodyColor = cssVar('popover-foreground');
    Chart.defaults.plugins.tooltip.borderColor = cssVar('border');
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
  }
  const chartColors = () => [1, 2, 3, 4, 5].map((i) => cssVar('chart-' + i));

  function downloadCSV(name, rows) {
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = name; a.click();
    toast(`Exported ${rows.length - 1} rows to ${name}`);
  }

  // ---------- Navigation ----------
  const NAV = [
    ['Overview', [['dashboard', 'Dashboard', 'layout-dashboard'], ['calendar', 'Calendar', 'calendar-days'], ['bookings', 'Bookings', 'calendar-check', () => bookings.filter((b) => b.status === 'pending').length]]],
    ['Business', [['services', 'Services', 'layers'], ['availability', 'Availability', 'clock'], ['team', 'Team', 'users'], ['customers', 'Customers', 'contact'], ['forms', 'Booking forms', 'list-checks']]],
    ['Growth', [['pages', 'Booking pages', 'globe'], ['payments', 'Payments', 'credit-card'], ['workflows', 'Automation', 'workflow'], ['analytics', 'Analytics', 'chart-column']]],
    ['Workspace', [['integrations', 'Integrations', 'blocks'], ['settings', 'Settings', 'settings']]],
  ];
  function renderNav(active) {
    $('#side-nav').innerHTML = NAV.map(([group, items]) => `<div><p class="sidebar-label">${group}</p><div class="space-y-0.5">${items.map(([id, label, icon, badge]) =>
      `<a href="#${id}" class="sidebar-btn ${active === id ? 'active' : ''}"><i data-lucide="${icon}"></i>${label}${badge && badge() ? `<span class="ml-auto text-xs font-medium tabular-nums text-muted-foreground">${badge()}</span>` : ''}</a>`).join('')}</div></div>`).join('');
  }

  const views = {};

  // ================= Dashboard =================
  views.dashboard = () => {
    const now = new Date();
    const todays = bookings.filter((b) => sameDay(b.start, now) && b.status !== 'cancelled');
    const upcoming = bookings.filter((b) => b.start > now && ['confirmed', 'pending'].includes(b.status)).slice(0, 6);
    const revenue = bookings.filter((b) => b.paid === 'paid').reduce((s, b) => s + b.amount, 0);
    const pending = bookings.filter((b) => b.status === 'pending').length;
    const stats = [['Total bookings', bookings.length, 'calendar-check', '+12.4% from last month'], ['Revenue', revenue, 'dollar-sign', '+8.1% from last month', '$'], ['New customers', 38, 'user-plus', '+21% from last month', '+'], ['No-show rate', 3.2, 'user-x', '−1.4% from last month', '', '%']];
    return `
    ${pageHeader('Dashboard', `${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })} · ${todays.length} appointments today, ${pending} awaiting approval`, btn('Copy booking link', 'link', 'data-copy="https://slotra.app/aura-wellness"') + btn('View calendar', 'calendar-days', 'onclick="location.hash=\'calendar\'"', ''))}
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      ${stats.map(([l, v, ic, d, pre = '', suf = '']) => `<div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">${l}</p><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i></div>
        <div class="card-content"><p class="text-2xl font-bold" data-count="${v}" data-prefix="${pre}" data-suffix="${suf}">0</p><p class="text-xs text-muted-foreground">${d}</p></div></div>`).join('')}
    </div>
    <div class="mt-4 grid gap-4 xl:grid-cols-7">
      <div class="card xl:col-span-4">${cardHead('Revenue & bookings', 'Last 12 weeks', '<div class="tabs-list !h-8" id="rev-range"><button class="tabs-trigger !text-xs" data-state="active">12W</button><button class="tabs-trigger !text-xs">6M</button><button class="tabs-trigger !text-xs">1Y</button></div>')}<div class="card-content h-[300px]"><canvas id="rev-chart"></canvas></div></div>
      <div class="card xl:col-span-3">${cardHead('Upcoming', `${upcoming.length} next appointments`, '<a href="#bookings" class="btn btn-ghost btn-sm">View all</a>')}
        <div class="card-content space-y-1">${upcoming.map((b) => `<button data-booking="${b.id}" class="flex w-full items-center gap-3 rounded-md p-2 -mx-2 text-left hover:bg-muted/60">${avatar(b.customer.name, 'h-9 w-9 text-xs')}<div class="flex-1 min-w-0"><p class="text-sm font-medium truncate">${b.customer.name}</p><p class="text-xs text-muted-foreground truncate">${b.service.name} · ${b.provider.name.split(' ')[0]}</p></div><div class="text-right"><p class="text-sm font-medium">${fDate(b.start, { weekday: 'short', day: 'numeric' })}</p><p class="text-xs text-muted-foreground">${fTime(b.start)}</p></div></button>`).join('') || empty('calendar', 'Nothing coming up')}</div></div>
    </div>
    <div class="mt-4 grid gap-4 xl:grid-cols-3">
      <div class="card">${cardHead("Today's schedule", `${todays.length} appointments`)}
        <div class="card-content">${todays.length ? `<ol class="relative border-l ml-1.5 space-y-4">${todays.map((b) => `<li class="pl-5 relative"><span class="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background" style="background:${b.service.color}"></span>
          <button data-booking="${b.id}" class="text-left w-full rounded-md hover:bg-muted/60 -m-1 p-1"><p class="text-xs text-muted-foreground">${fTime(b.start)} – ${fTime(b.end)}</p><p class="text-sm font-medium">${b.service.name}</p><p class="text-xs text-muted-foreground">${b.customer.name} · ${b.provider.name}</p></button></li>`).join('')}</ol>` : empty('coffee', 'No appointments today')}</div></div>
      <div class="card">${cardHead('Booking status', 'All bookings')}<div class="card-content"><div class="relative h-48"><canvas id="status-chart"></canvas><div class="absolute inset-0 grid place-items-center pointer-events-none"><div class="text-center"><p class="text-2xl font-bold">${bookings.length}</p><p class="text-xs text-muted-foreground">bookings</p></div></div></div><div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm" id="status-legend"></div></div></div>
      <div class="card">${cardHead('Team utilisation', 'Booked share of available hours')}<div class="card-content space-y-4">${team.map((t) => `<div class="flex items-center gap-3">${avatar(t.name, 'h-8 w-8 text-xs')}<div class="flex-1"><div class="flex justify-between text-sm"><span class="font-medium">${t.name}</span><span class="text-muted-foreground tabular-nums">${t.utilization}%</span></div><div class="progress mt-1.5 !h-1.5"><div style="width:0" data-w="${t.utilization}%"></div></div></div></div>`).join('')}</div></div>
    </div>`;
  };
  views.dashboard.after = () => {
    const [c1, c2] = chartColors();
    charts.push(new Chart($('#rev-chart'), {
      data: {
        labels: Array.from({ length: 12 }, (_, i) => `W${i + 1}`),
        datasets: [
          { type: 'line', label: 'Revenue', data: [2.1, 2.6, 2.4, 3.1, 3.4, 3.0, 3.8, 4.2, 3.9, 4.6, 5.1, 5.6].map((x) => x * 1000), borderColor: cssVar('foreground'), backgroundColor: cssVar('foreground', 0.06), fill: true, tension: 0.35, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, yAxisID: 'y' },
          { type: 'bar', label: 'Bookings', data: [38, 44, 41, 52, 57, 49, 61, 68, 63, 72, 80, 86], backgroundColor: cssVar('muted-foreground', 0.25), hoverBackgroundColor: cssVar('muted-foreground', 0.45), borderRadius: 4, barPercentage: 0.6, yAxisID: 'y1' },
        ],
      },
      options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'top', align: 'end' } },
        scales: { y: { ticks: { callback: (v) => '$' + v / 1000 + 'k' }, grid: { color: cssVar('border') }, border: { display: false } }, y1: { position: 'right', grid: { display: false }, border: { display: false } }, x: { grid: { display: false } } } },
    }));
    const keys = Object.keys(LABEL);
    const counts = keys.map((s) => bookings.filter((b) => b.status === s).length);
    const colors = [cssVar('success'), cssVar('warning'), cssVar('info'), cssVar('destructive'), 'hsl(280 65% 60%)', cssVar('muted-foreground')];
    charts.push(new Chart($('#status-chart'), { type: 'doughnut', data: { labels: Object.values(LABEL), datasets: [{ data: counts, backgroundColor: colors, borderWidth: 2, borderColor: cssVar('card') }] }, options: { maintainAspectRatio: false, cutout: '72%', plugins: { legend: { display: false } } } }));
    $('#status-legend').innerHTML = keys.map((k, i) => counts[i] ? `<span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${colors[i]}"></span><span class="text-muted-foreground">${LABEL[k]}</span><span class="ml-auto font-medium tabular-nums">${counts[i]}</span></span>` : '').join('');
    $$('#rev-range button').forEach((b) => b.addEventListener('click', () => {
      $$('#rev-range button').forEach((x) => (x.dataset.state = x === b ? 'active' : ''));
      charts[0].data.datasets.forEach((d) => (d.data = d.data.map((v) => Math.round(v * (0.85 + Math.random() * 0.3)))));
      charts[0].update();
    }));
    requestAnimationFrame(() => $$('[data-w]').forEach((el) => (el.style.width = el.dataset.w)));
  };

  // ================= Calendar =================
  const calState = { mode: 'week', offset: 0, providers: new Set(team.map((t) => t.id)) };
  views.calendar = () => `
    ${pageHeader('Calendar', 'Appointments across your team, by week or month.', `
      <div class="tabs-list" id="cal-mode"><button data-m="week" class="tabs-trigger">Week</button><button data-m="month" class="tabs-trigger">Month</button></div>
      <div class="flex items-center gap-1"><button id="cal-prev" class="btn btn-outline btn-icon btn-sm" aria-label="Previous"><i data-lucide="chevron-left"></i></button><button id="cal-today" class="btn btn-outline btn-sm">Today</button><button id="cal-next" class="btn btn-outline btn-icon btn-sm" aria-label="Next"><i data-lucide="chevron-right"></i></button></div>
      ${btn('Sync', 'refresh-cw', 'id="cal-sync"')}`)}
    <div class="mb-4 flex flex-wrap items-center gap-2" id="cal-providers"></div>
    <div class="card overflow-hidden"><div class="border-b px-4 py-3 text-sm font-semibold" id="cal-range"></div><div class="overflow-x-auto" id="cal-body"></div></div>`;
  views.calendar.after = () => {
    const draw = () => {
      $$('#cal-mode button').forEach((b) => (b.dataset.state = b.dataset.m === calState.mode ? 'active' : ''));
      $('#cal-providers').innerHTML = '<span class="text-sm text-muted-foreground mr-1">Show:</span>' + team.map((t) => `<label class="flex items-center gap-2 rounded-md border px-2.5 h-8 text-sm cursor-pointer hover:bg-accent"><input type="checkbox" class="checkbox" data-p="${t.id}" ${calState.providers.has(t.id) ? 'checked' : ''}>${t.name.split(' ')[0]}</label>`).join('');
      const visible = bookings.filter((b) => calState.providers.has(b.provider.id) && !['cancelled', 'rejected'].includes(b.status));
      calState.mode === 'week' ? drawWeek(visible) : drawMonth(visible);
      lucide.createIcons();
    };
    // Overlapping events share the day column side by side
    function layoutLanes(evs) {
      evs.sort((a, b) => a.start - b.start);
      let cluster = [], lanes = [], clusterEnd = 0;
      const flush = () => { cluster.forEach((e) => (e._cols = lanes.length)); cluster = []; lanes = []; };
      evs.forEach((e) => {
        if (e.start >= clusterEnd) flush();
        let lane = lanes.findIndex((end) => end <= e.start);
        if (lane === -1) { lane = lanes.length; lanes.push(e.end); } else lanes[lane] = e.end;
        e._lane = lane; cluster.push(e); clusterEnd = Math.max(clusterEnd, e.end);
      });
      flush();
    }
    function drawWeek(list) {
      const start = new Date(DB.monday); start.setDate(start.getDate() + calState.offset * 7);
      const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
      $('#cal-range').textContent = `${fDate(days[0], { month: 'long', day: 'numeric' })} – ${fDate(days[6], { month: 'long', day: 'numeric', year: 'numeric' })}`;
      const H0 = 8, H1 = 21, PX = 60, now = new Date();
      let html = `<div class="week-grid min-w-[880px]"><div class="border-b"></div>${days.map((d) => `<div class="border-b border-l py-2 text-center"><p class="text-xs text-muted-foreground">${fDate(d, { weekday: 'short' })}</p><p class="mx-auto mt-0.5 grid h-8 w-8 place-items-center rounded-full text-sm font-semibold ${sameDay(d, now) ? 'bg-primary text-primary-foreground' : ''}">${d.getDate()}</p></div>`).join('')}`;
      html += `<div>${Array.from({ length: H1 - H0 }, (_, i) => `<div class="hour-row relative !border-t-0">${i ? `<span class="absolute -top-2 right-2 text-[11px] text-muted-foreground whitespace-nowrap">${fTime(new Date(2000, 0, 1, H0 + i))}</span>` : ''}</div>`).join('')}</div>`;
      days.forEach((d) => {
        const evs = list.filter((b) => sameDay(b.start, d));
        layoutLanes(evs);
        html += `<div class="relative border-l ${d.getDay() === 0 ? 'bg-muted/40' : ''}">${Array.from({ length: H1 - H0 }, (_, i) => `<div class="hour-row ${i ? '' : '!border-t-0'}"></div>`).join('')}`;
        evs.forEach((b) => {
          const top = (b.start.getHours() - H0 + b.start.getMinutes() / 60) * PX;
          const w = 100 / b._cols;
          html += `<div data-booking="${b.id}" class="event-block" style="top:${top + 1}px;height:${Math.max((b.service.duration / 60) * PX - 3, 24)}px;left:calc(${b._lane * w}% + 2px);width:calc(${w}% - 4px);${eventStyle(b.service.color)}">
            <p class="font-semibold truncate">${b.customer.name}</p><p class="text-muted-foreground truncate">${fTime(b.start)} · ${b.service.name}</p>${b.status === 'pending' ? '<span class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warning"></span>' : ''}</div>`;
        });
        if (sameDay(d, now) && now.getHours() >= H0 && now.getHours() < H1) html += `<div class="absolute inset-x-0 z-10 h-px bg-destructive" style="top:${(now.getHours() - H0 + now.getMinutes() / 60) * PX}px"><span class="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-destructive"></span></div>`;
        html += '</div>';
      });
      $('#cal-body').innerHTML = html + '</div>';
    }
    function drawMonth(list) {
      const ref = new Date(); ref.setDate(1); ref.setMonth(ref.getMonth() + calState.offset);
      $('#cal-range').textContent = ref.toLocaleDateString([], { month: 'long', year: 'numeric' });
      const start = new Date(ref); start.setDate(1 - ((ref.getDay() + 6) % 7));
      let html = '<div class="grid grid-cols-7 min-w-[720px]">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="border-b px-3 py-2 text-xs text-muted-foreground">${d}</div>`).join('');
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        const evs = list.filter((b) => sameDay(b.start, d));
        html += `<div class="min-h-[108px] border-b border-l p-1.5 ${d.getMonth() === ref.getMonth() ? '' : 'bg-muted/40 text-muted-foreground'}"><p class="mb-1 grid h-6 w-6 place-items-center rounded-full text-xs ${sameDay(d, new Date()) ? 'bg-primary text-primary-foreground' : ''}">${d.getDate()}</p>
          ${evs.slice(0, 3).map((b) => `<div data-booking="${b.id}" class="mb-0.5 cursor-pointer truncate rounded-sm border-l-2 px-1.5 py-0.5 text-[11px] hover:opacity-80" style="${eventStyle(b.service.color)}">${fTime(b.start)} ${b.customer.name.split(' ')[0]}</div>`).join('')}
          ${evs.length > 3 ? `<p class="px-1.5 text-[11px] text-muted-foreground">+${evs.length - 3} more</p>` : ''}</div>`;
      }
      $('#cal-body').innerHTML = html + '</div>';
    }
    $('#cal-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { calState.mode = b.dataset.m; calState.offset = 0; draw(); } });
    $('#cal-prev').addEventListener('click', () => { calState.offset--; draw(); });
    $('#cal-next').addEventListener('click', () => { calState.offset++; draw(); });
    $('#cal-today').addEventListener('click', () => { calState.offset = 0; draw(); });
    $('#cal-sync').addEventListener('click', (e) => { const i = e.currentTarget.querySelector('svg'); i.classList.add('animate-spin'); setTimeout(() => { i.classList.remove('animate-spin'); toast('Synced with Google Calendar. 2 busy blocks imported.', 'info'); }, 1000); });
    $('#cal-providers').addEventListener('change', (e) => { const id = e.target.dataset.p; if (!id) return; e.target.checked ? calState.providers.add(id) : calState.providers.delete(id); draw(); });
    draw();
  };

  // ================= Bookings =================
  const bk = { tab: 'upcoming', q: '', page: 0 };
  const TABS = [['upcoming', 'Upcoming'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['noshow', 'No-show'], ['all', 'All']];
  const matchTab = (b, tab) => {
    if (tab === 'upcoming') return b.start > new Date() && ['confirmed', 'pending'].includes(b.status);
    return tab === 'all' || b.status === tab;
  };
  const filterBookings = () => bookings.filter((b) => matchTab(b, bk.tab) && (!bk.q || `${b.customer.name} ${b.service.name} ${b.id} ${b.provider.name}`.toLowerCase().includes(bk.q)));
  views.bookings = () => `
    ${pageHeader('Bookings', 'Every appointment, from request to completion.', btn('Export CSV', 'download', 'id="bk-export"') + btn('New booking', 'plus', 'data-open="new-booking-modal"', ''))}
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <div class="overflow-x-auto max-w-full"><div class="tabs-list" id="bk-tabs"></div></div>
      <div class="relative ml-auto w-full sm:w-64"><i data-lucide="search" class="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"></i><input id="bk-search" class="input pl-8" placeholder="Filter bookings…" value="${bk.q}"></div>
    </div>
    <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[860px]"><thead><tr><th>Customer</th><th>Service</th><th>Provider</th><th>Date & time</th><th>Payment</th><th>Status</th><th class="text-right">Actions</th></tr></thead><tbody id="bk-rows"></tbody></table></div>
      <div class="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground" id="bk-pager"></div></div>`;
  views.bookings.after = () => {
    const PER = 10;
    const draw = () => {
      $('#bk-tabs').innerHTML = TABS.map(([id, l]) => `<button data-t="${id}" class="tabs-trigger" data-state="${bk.tab === id ? 'active' : ''}">${l}<span class="text-xs text-muted-foreground tabular-nums">${bookings.filter((b) => matchTab(b, id)).length}</span></button>`).join('');
      const list = filterBookings();
      const pages = Math.max(1, Math.ceil(list.length / PER));
      bk.page = Math.min(bk.page, pages - 1);
      const rows = list.slice(bk.page * PER, bk.page * PER + PER);
      $('#bk-rows').innerHTML = rows.length ? rows.map((b) => `<tr data-booking="${b.id}" class="cursor-pointer">
        <td><div class="flex items-center gap-3">${avatar(b.customer.name)}<div><p class="font-medium">${b.customer.name}</p><p class="text-xs text-muted-foreground font-mono">${b.id}</p></div></div></td>
        <td><span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full shrink-0" style="background:${b.service.color}"></span>${b.service.name}</span></td>
        <td>${b.provider.name}</td>
        <td><p>${fDate(b.start, { weekday: 'short', month: 'short', day: 'numeric' })}</p><p class="text-xs text-muted-foreground">${fTime(b.start)} – ${fTime(b.end)}</p></td>
        <td>${payStatus(b)}</td><td>${status(b.status)}</td>
        <td class="text-right">${b.status === 'pending' ? `<div class="inline-flex gap-1"><button data-act="approve" data-id="${b.id}" class="btn btn-outline btn-sm">Approve</button><button data-act="reject" data-id="${b.id}" class="btn btn-ghost btn-sm text-destructive">Reject</button></div>` : '<i data-lucide="chevron-right" class="inline h-4 w-4 text-muted-foreground"></i>'}</td></tr>`).join('')
        : `<tr><td colspan="7">${empty('inbox', 'No bookings match these filters')}</td></tr>`;
      $('#bk-pager').innerHTML = `<span>${list.length ? `Showing ${bk.page * PER + 1}–${Math.min(list.length, (bk.page + 1) * PER)} of ${list.length}` : 'No results'}</span>
        <div class="flex items-center gap-2"><span>Page ${bk.page + 1} of ${pages}</span><button data-pg="-1" class="btn btn-outline btn-icon btn-sm" ${bk.page === 0 ? 'disabled' : ''} aria-label="Previous page"><i data-lucide="chevron-left"></i></button><button data-pg="1" class="btn btn-outline btn-icon btn-sm" ${bk.page >= pages - 1 ? 'disabled' : ''} aria-label="Next page"><i data-lucide="chevron-right"></i></button></div>`;
      lucide.createIcons();
    };
    $('#bk-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { bk.tab = b.dataset.t; bk.page = 0; draw(); } });
    $('#bk-search').addEventListener('input', (e) => { bk.q = e.target.value.toLowerCase(); bk.page = 0; draw(); });
    $('#bk-pager').addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (b) { bk.page += +b.dataset.pg; draw(); } });
    $('#bk-export').addEventListener('click', () => downloadCSV('bookings.csv', [['ID', 'Customer', 'Email', 'Service', 'Provider', 'Start', 'Status', 'Payment', 'Amount'], ...filterBookings().map((b) => [b.id, b.customer.name, b.customer.email, b.service.name, b.provider.name, b.start.toISOString(), b.status, b.paid, b.amount])]));
    views.bookings.redraw = draw;
    draw();
  };

  // Booking sheet + actions
  function setStatus(b, s, msg) {
    (b.history = b.history || []).push({ status: s, at: new Date() });
    b.status = s;
    toast(msg);
    current === 'bookings' ? views.bookings.redraw() : route(true);
    renderNav(current); lucide.createIcons();
  }
  function openBooking(id) {
    const b = bookings.find((x) => x.id === id);
    if (!b) return;
    $('#bd-ref').textContent = b.id;
    const history = [{ status: 'Created from booking page', at: new Date(b.start.getTime() - 5 * 864e5) }, ...(b.status !== 'pending' ? [{ status: LABEL[b.status], at: new Date(b.start.getTime() - 4 * 864e5) }] : []), ...(b.history || []).map((h) => ({ status: LABEL[h.status], at: h.at }))];
    const row = (k, v) => `<div class="flex justify-between gap-4 py-2"><dt class="text-muted-foreground">${k}</dt><dd class="text-right">${v}</dd></div>`;
    $('#bd-body').innerHTML = `
      <div class="flex items-center gap-2">${status(b.status)}${payStatus(b)}</div>
      <div class="mt-4 rounded-lg border p-4" style="border-left:3px solid ${b.service.color}">
        <p class="font-semibold">${b.service.name}</p>
        <p class="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><i data-lucide="calendar" class="h-4 w-4"></i>${fDate(b.start, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <p class="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><i data-lucide="clock" class="h-4 w-4"></i>${fTime(b.start)} – ${fTime(b.end)} (${b.service.duration} min)</p>
        <p class="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><i data-lucide="map-pin" class="h-4 w-4"></i>${b.service.location}</p>
      </div>
      <h4 class="mt-6 mb-2 text-sm font-medium">Customer</h4>
      <div class="flex items-center gap-3 rounded-lg border p-3">${avatar(b.customer.name, 'h-10 w-10 text-sm')}<div class="flex-1 min-w-0"><p class="text-sm font-medium">${b.customer.name}</p><p class="text-xs text-muted-foreground truncate">${b.customer.email} · ${b.customer.phone}</p></div><button data-customer="${b.customer.id}" class="btn btn-ghost btn-sm">View</button></div>
      <h4 class="mt-6 mb-2 text-sm font-medium">Provider</h4>
      <select id="bd-reassign" class="select">${team.filter((t) => t.services.includes(b.service.id)).map((t) => `<option value="${t.id}" ${t.id === b.provider.id ? 'selected' : ''}>${t.name}</option>`).join('')}</select>
      <h4 class="mt-6 mb-1 text-sm font-medium">Booking answers</h4>
      <dl class="divide-y text-sm">${Object.entries(b.answers).map(([k, v]) => row(k, v)).join('')}</dl>
      <h4 class="mt-6 mb-2 text-sm font-medium">Internal note</h4>
      <textarea class="textarea" rows="3" placeholder="Only visible to staff">${b.notes}</textarea>
      <h4 class="mt-6 mb-3 text-sm font-medium">History</h4>
      <ol class="relative ml-1 border-l space-y-4">${history.map((h) => `<li class="relative pl-5"><span class="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-foreground"></span><p class="text-sm">${h.status}</p><p class="text-xs text-muted-foreground">${fDate(h.at)} · ${fTime(h.at)}</p></li>`).join('')}</ol>`;
    const acts = {
      pending: [['approve', 'Approve', 'check', ''], ['reject', 'Reject', 'x', 'btn-outline text-destructive']],
      confirmed: [['reschedule', 'Reschedule', 'calendar-clock', 'btn-outline'], ['complete', 'Mark completed', 'check-check', 'btn-outline'], ['noshow', 'Mark no-show', 'user-x', 'btn-outline'], ['cancel', 'Cancel booking', 'calendar-x', 'btn-destructive']],
    }[b.status] || [['rebook', 'Book again', 'repeat', 'btn-outline'], ['invoice', 'Download invoice', 'file-down', 'btn-outline']];
    $('#bd-actions').innerHTML = acts.map(([a, l, ic, cls]) => `<button data-act="${a}" data-id="${b.id}" class="btn ${cls}"><i data-lucide="${ic}"></i>${l}</button>`).join('');
    $('#bd-reassign').addEventListener('change', (e) => { b.provider = team.find((t) => t.id === e.target.value); toast(`Reassigned to ${b.provider.name}. Customer and provider notified.`, 'info'); });
    lucide.createIcons();
    openLayer('booking-drawer');
  }
  function handleAction(act, id) {
    const b = bookings.find((x) => x.id === id);
    const drawerOpen = $('#booking-drawer').classList.contains('open');
    const map = {
      approve: () => setStatus(b, 'confirmed', `Approved. A confirmation was sent to ${b.customer.name}.`),
      reject: () => setStatus(b, 'rejected', 'Booking rejected and the customer was notified.'),
      cancel: () => confirm(`Cancel ${b.customer.name}'s booking?`) && setStatus(b, 'cancelled', 'Booking cancelled. The slot is available again.'),
      complete: () => setStatus(b, 'completed', 'Marked as completed. Feedback request queued.'),
      noshow: () => setStatus(b, 'noshow', 'Marked as no-show. Follow-up workflow triggered.'),
      reschedule: () => toast('Reschedule link sent to the customer', 'info'),
      rebook: () => openLayer('new-booking-modal'),
      invoice: () => toast(`Invoice INV-${id.slice(3)}.pdf generated`, 'info'),
    };
    map[act]?.();
    if (drawerOpen && ['approve', 'reject', 'cancel', 'complete', 'noshow'].includes(act)) openBooking(id);
  }

  // ================= Services =================
  views.services = () => `
    ${pageHeader('Services', 'What customers can book, how long it takes and what it costs.', btn('New service', 'plus', 'data-open="service-modal" data-new-service', ''))}
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" id="svc-grid">
      ${services.map((s) => `<div class="card flex flex-col ${s.active ? '' : 'opacity-60'}" data-svc="${s.id}">
        <div class="card-header flex-row items-start justify-between space-y-0">
          <div class="flex items-center gap-3"><span class="flex h-10 w-10 items-center justify-center rounded-md border" style="color:${s.color}"><i data-lucide="${s.icon}" class="h-5 w-5"></i></span><div><p class="font-semibold leading-tight">${s.name}</p><p class="text-sm text-muted-foreground">${s.duration} min · ${s.price ? money(s.price) : 'Free'}</p></div></div>
          <label class="switch" title="Published"><input type="checkbox" data-svc-toggle="${s.id}" ${s.active ? 'checked' : ''}><span></span></label>
        </div>
        <div class="card-content flex-1 space-y-3">
          <div class="flex flex-wrap gap-1.5"><span class="badge badge-secondary font-medium">${s.type === 'group' ? `Group · ${s.capacity} seats` : 'One-to-one'}</span><span class="badge badge-outline font-medium">${s.location}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-muted-foreground">${s.bookings} bookings</span><div class="flex -space-x-2">${team.filter((t) => t.services.includes(s.id)).map((t) => avatar(t.name, 'h-7 w-7 text-[10px] ring-2 ring-background')).join('')}</div></div>
        </div>
        <div class="card-footer gap-2 border-t pt-4"><button class="btn btn-outline btn-sm flex-1" data-copy="https://slotra.app/aura-wellness/${s.id}"><i data-lucide="link"></i>Copy link</button><button class="btn btn-outline btn-sm flex-1" data-edit-service="${s.id}"><i data-lucide="pencil"></i>Edit</button><button class="btn btn-outline btn-icon btn-sm" data-dup-service="${s.id}" title="Duplicate"><i data-lucide="copy"></i></button></div>
      </div>`).join('')}
      <button data-open="service-modal" data-new-service class="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-colors"><i data-lucide="plus" class="h-5 w-5"></i>Add service</button>
    </div>`;
  views.services.after = () => {
    $('#svc-grid').addEventListener('change', (e) => {
      const id = e.target.dataset.svcToggle; if (!id) return;
      const s = services.find((x) => x.id === id);
      s.active = e.target.checked;
      e.target.closest('[data-svc]').classList.toggle('opacity-60', !s.active);
      toast(`${s.name} ${s.active ? 'published' : 'unpublished'}`, 'info');
    });
  };

  // ================= Availability =================
  const week = { Monday: [['09:00', '13:00'], ['14:00', '20:00']], Tuesday: [['09:00', '20:00']], Wednesday: [['09:00', '20:00']], Thursday: [['09:00', '13:00'], ['14:00', '20:00']], Friday: [['09:00', '18:00']], Saturday: [['10:00', '16:00']], Sunday: [] };
  const overrides = [{ date: 'Dec 24, 2026', label: 'Christmas Eve', hours: '10:00 – 14:00' }, { date: 'Dec 25, 2026', label: 'Christmas Day', hours: 'Closed' }, { date: 'Jan 1, 2027', label: "New Year's Day", hours: 'Closed' }];
  views.availability = () => `
    ${pageHeader('Availability', 'Working hours, time off and booking rules decide which slots customers see.', `<select class="select !h-8 !w-auto" aria-label="Schedule for">${team.map((t) => `<option>${t.name}</option>`).join('')}<option>Studio default</option></select>` + btn('Save changes', 'save', 'id="av-save"', ''))}
    <div class="grid gap-4 xl:grid-cols-3">
      <div class="card xl:col-span-2">${cardHead('Weekly hours', 'Add more than one range to a day for split shifts.', '<span class="badge badge-outline font-medium gap-1"><i data-lucide="globe" class="h-3 w-3"></i>America/Los_Angeles</span>')}<div class="divide-y border-t" id="av-week"></div></div>
      <div class="space-y-4">
        <div class="card">${cardHead('Booking rules')}<div class="card-content space-y-4 text-sm">
          ${[['Slot interval', ['15 min', '30 min', '60 min'], 1], ['Minimum notice', ['1 hour', '2 hours', '24 hours'], 1], ['Booking window', ['30 days', '60 days', '90 days'], 1], ['Buffer after', ['None', '10 min', '15 min'], 1], ['Max per day', ['No limit', '6', '8', '10'], 2]].map(([l, opts, sel]) => `<div class="flex items-center justify-between gap-4"><label class="label">${l}</label><select class="select !h-8 !w-36">${opts.map((o, i) => `<option ${i === sel ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`).join('')}
          <div class="separator"></div>
          <label class="flex items-center justify-between gap-4"><span class="label leading-snug">Check connected calendars for conflicts</span><span class="switch"><input type="checkbox" checked><span></span></span></label>
        </div></div>
        <div class="card">${cardHead('Time off & date overrides', '', '<button id="add-override" class="btn btn-outline btn-sm"><i data-lucide="plus"></i>Add</button>')}<div class="divide-y border-t text-sm" id="av-overrides"></div></div>
      </div>
    </div>`;
  views.availability.after = () => {
    const drawWeek = () => {
      $('#av-week').innerHTML = Object.entries(week).map(([d, ranges]) => `<div class="flex flex-wrap items-start gap-4 px-6 py-4 sm:flex-nowrap">
        <label class="flex w-36 items-center gap-3 pt-1.5"><span class="switch"><input type="checkbox" data-day="${d}" ${ranges.length ? 'checked' : ''}><span></span></span><span class="text-sm font-medium ${ranges.length ? '' : 'text-muted-foreground'}">${d}</span></label>
        <div class="flex-1 space-y-2">${ranges.length ? ranges.map(([a, b], i) => `<div class="flex items-center gap-2"><input type="time" value="${a}" class="input !w-32" data-r="${d}:${i}:0"><span class="text-muted-foreground">–</span><input type="time" value="${b}" class="input !w-32" data-r="${d}:${i}:1"><button data-rm-range="${d}:${i}" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove range"><i data-lucide="trash-2"></i></button></div>`).join('') : '<p class="pt-1.5 text-sm text-muted-foreground">Unavailable</p>'}</div>
        ${ranges.length ? `<button data-add-range="${d}" class="btn btn-outline btn-icon btn-sm" title="Add a range"><i data-lucide="plus"></i></button>` : ''}</div>`).join('');
      lucide.createIcons();
    };
    const drawOv = () => {
      $('#av-overrides').innerHTML = overrides.map((o, i) => `<div class="flex items-center gap-3 px-6 py-3"><i data-lucide="${o.hours === 'Closed' ? 'calendar-off' : 'calendar-clock'}" class="h-4 w-4 text-muted-foreground"></i><div class="flex-1"><p class="font-medium">${o.label}</p><p class="text-xs text-muted-foreground">${o.date} · ${o.hours}</p></div><button data-rm-ov="${i}" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove"><i data-lucide="x"></i></button></div>`).join('') || `<p class="px-6 py-4 text-sm text-muted-foreground">No time off scheduled</p>`;
      lucide.createIcons();
    };
    $('#av-week').addEventListener('click', (e) => {
      const add = e.target.closest('[data-add-range]'), rm = e.target.closest('[data-rm-range]');
      if (add) { week[add.dataset.addRange].push(['17:00', '19:00']); drawWeek(); }
      if (rm) { const [d, i] = rm.dataset.rmRange.split(':'); week[d].splice(+i, 1); drawWeek(); }
    });
    $('#av-week').addEventListener('change', (e) => {
      if (e.target.dataset.day) { week[e.target.dataset.day] = e.target.checked ? [['09:00', '17:00']] : []; drawWeek(); }
      if (e.target.dataset.r) { const [d, i, j] = e.target.dataset.r.split(':'); week[d][i][j] = e.target.value; }
    });
    $('#av-overrides').addEventListener('click', (e) => { const b = e.target.closest('[data-rm-ov]'); if (b) { overrides.splice(+b.dataset.rmOv, 1); drawOv(); } });
    $('#add-override').addEventListener('click', () => { overrides.push({ date: 'Nov 27, 2026', label: 'Staff training', hours: 'Closed' }); drawOv(); toast('Time off added', 'info'); });
    $('#av-save').addEventListener('click', () => toast('Availability saved. New slots follow the updated schedule.'));
    drawWeek(); drawOv();
  };

  // ================= Team =================
  views.team = () => `
    ${pageHeader('Team', 'Invite staff, choose their services and decide how bookings are assigned.', btn('Invite member', 'user-plus', 'id="invite-btn"', ''))}
    <div id="invite-panel" class="hidden mb-4 card"><form id="invite-form" class="card-content !pt-6 grid gap-3 sm:grid-cols-4 items-end"><div class="grid gap-2 sm:col-span-2"><label class="label">Email</label><input required type="email" class="input" placeholder="new.member@aurawellness.com"></div><div class="grid gap-2"><label class="label">Role</label><select class="select"><option>Employee</option><option>Admin</option><option>Receptionist (custom)</option></select></div><button class="btn">Send invite</button></form></div>
    <div class="card mb-4">${cardHead('Assignment mode', 'How bookings are shared between eligible providers')}<div class="card-content grid gap-3 sm:grid-cols-2 xl:grid-cols-4" id="assign-mode">
      ${[['shuffle', 'Round-robin', 'Spread bookings evenly'], ['users', 'Collective', 'Everyone must be free'], ['mouse-pointer-click', 'Customer chooses', 'Customer picks a provider'], ['hand', 'Manual', 'Admin assigns later']].map(([ic, l, d], i) => `<button class="option p-4 text-left ${i === 2 ? 'selected' : ''}"><i data-lucide="${ic}" class="h-4 w-4"></i><p class="mt-2 text-sm font-medium">${l}</p><p class="text-xs text-muted-foreground">${d}</p></button>`).join('')}</div></div>
    <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[760px]"><thead><tr><th>Member</th><th>Role</th><th>Services</th><th>Utilisation</th><th>Rating</th><th>Accepting bookings</th></tr></thead><tbody>
      ${team.map((t) => `<tr><td><div class="flex items-center gap-3">${avatar(t.name, 'h-9 w-9 text-xs')}<div><p class="font-medium">${t.name}</p><p class="text-xs text-muted-foreground">${t.role}</p></div></div></td>
        <td><span class="badge badge-outline font-medium">${t.permission}</span></td>
        <td><div class="flex flex-wrap gap-1">${t.services.map((sid) => `<span class="badge badge-secondary font-medium">${services.find((s) => s.id === sid).name.split(' ')[0]}</span>`).join('')}</div></td>
        <td class="w-40"><div class="flex items-center gap-2"><div class="progress !h-1.5"><div style="width:${t.utilization}%"></div></div><span class="text-xs tabular-nums text-muted-foreground">${t.utilization}%</span></div></td>
        <td><span class="flex items-center gap-1"><i data-lucide="star" class="h-3.5 w-3.5 fill-current text-warning"></i>${t.rating}</span></td>
        <td><label class="switch"><input type="checkbox" data-accept="${t.id}" ${t.accepting ? 'checked' : ''}><span></span></label></td></tr>`).join('')}
    </tbody></table></div></div>`;
  views.team.after = () => {
    $$('#assign-mode button').forEach((b) => b.addEventListener('click', () => { $$('#assign-mode button').forEach((x) => x.classList.toggle('selected', x === b)); toast(`Assignment mode: ${b.querySelector('p').textContent}`, 'info'); }));
    $('#invite-btn').addEventListener('click', () => { $('#invite-panel').classList.toggle('hidden'); $('#invite-panel input').focus(); });
    $('#invite-form').addEventListener('submit', (e) => { e.preventDefault(); toast(`Invitation sent to ${e.target.querySelector('input').value}`); e.target.reset(); $('#invite-panel').classList.add('hidden'); });
    $$('[data-accept]').forEach((c) => c.addEventListener('change', () => { const t = team.find((x) => x.id === c.dataset.accept); t.accepting = c.checked; toast(`${t.name} ${t.accepting ? 'is accepting new bookings again' : 'won\'t receive new bookings. Existing bookings are kept.'}`, 'info'); }));
  };

  // ================= Customers =================
  let custQ = '';
  views.customers = () => `
    ${pageHeader('Customers', 'Profiles, history and notes for everyone who has booked.', btn('Export', 'download', 'id="cust-export"') + btn('Add customer', 'user-plus', 'onclick="UI.toast(\'Customer form opened\',\'info\')"', ''))}
    <div class="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">${[['Total customers', (customers.length * 31).toLocaleString(), 'users'], ['Returning', '64%', 'repeat'], ['Avg. lifetime value', '$412', 'gem'], ['New this month', '38', 'sparkles']].map(([l, v, ic]) => `<div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">${l}</p><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold">${v}</p></div></div>`).join('')}</div>
    <div class="mb-4 flex flex-wrap gap-2"><div class="relative flex-1 min-w-[220px] max-w-sm"><i data-lucide="search" class="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"></i><input id="cust-search" class="input pl-8" placeholder="Search name, email or phone…" value="${custQ}"></div><select class="select !w-auto" id="cust-tag"><option value="">All tags</option><option>VIP</option><option>New</option><option>Package</option><option>Subscriber</option></select></div>
    <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[760px]"><thead><tr><th>Customer</th><th>Phone</th><th class="text-right">Visits</th><th class="text-right">Total spent</th><th>Source</th><th>Tags</th></tr></thead><tbody id="cust-rows"></tbody></table></div></div>`;
  views.customers.after = () => {
    const list = () => customers.filter((c) => (!custQ || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(custQ)) && (!$('#cust-tag').value || c.tags.includes($('#cust-tag').value)));
    const draw = () => {
      $('#cust-rows').innerHTML = list().map((c) => `<tr data-customer="${c.id}" class="cursor-pointer"><td><div class="flex items-center gap-3">${avatar(c.name)}<div><p class="font-medium">${c.name}</p><p class="text-xs text-muted-foreground">${c.email}</p></div></div></td><td class="text-muted-foreground">${c.phone}</td><td class="text-right tabular-nums">${c.visits}</td><td class="text-right tabular-nums">${money(c.spent)}</td><td class="text-muted-foreground">${c.source}</td><td>${c.tags.map((t) => `<span class="badge badge-secondary font-medium">${t}</span>`).join(' ')}</td></tr>`).join('') || `<tr><td colspan="6">${empty('search-x', 'No customers found')}</td></tr>`;
      lucide.createIcons();
    };
    $('#cust-search').addEventListener('input', (e) => { custQ = e.target.value.toLowerCase(); draw(); });
    $('#cust-tag').addEventListener('change', draw);
    $('#cust-export').addEventListener('click', () => downloadCSV('customers.csv', [['Name', 'Email', 'Phone', 'Visits', 'Spent', 'Source'], ...list().map((c) => [c.name, c.email, c.phone, c.visits, c.spent, c.source])]));
    draw();
  };
  function openCustomer(id) {
    const c = customers.find((x) => x.id === id);
    const hist = bookings.filter((b) => b.customer.id === id).reverse();
    $('#cd-body').innerHTML = `
      <div class="flex items-center gap-4">${avatar(c.name, 'h-14 w-14 text-lg')}<div><p class="text-lg font-semibold">${c.name}</p><p class="text-sm text-muted-foreground">${c.email}</p><p class="text-sm text-muted-foreground">${c.phone}</p></div></div>
      <div class="mt-3 flex flex-wrap gap-1.5">${c.tags.map((t) => `<span class="badge badge-secondary font-medium">${t}</span>`).join('')}<span class="badge badge-outline font-medium">${c.source}</span></div>
      <div class="mt-4 flex gap-2"><button class="btn btn-outline btn-sm flex-1"><i data-lucide="mail"></i>Email</button><button class="btn btn-outline btn-sm flex-1"><i data-lucide="message-circle"></i>WhatsApp</button><button class="btn btn-sm flex-1" data-open="new-booking-modal"><i data-lucide="calendar-plus"></i>Book</button></div>
      <div class="mt-6 grid grid-cols-3 gap-2 text-center">${[[c.visits, 'Visits'], [money(c.spent), 'Spent'], [fDate(c.since, { month: 'short', year: 'numeric' }), 'Customer since']].map(([v, l]) => `<div class="rounded-lg border p-3"><p class="font-semibold">${v}</p><p class="text-xs text-muted-foreground">${l}</p></div>`).join('')}</div>
      <h4 class="mt-6 mb-2 text-sm font-medium">Package balance</h4>
      <div class="rounded-lg border p-4"><div class="flex justify-between text-sm"><span>10-Class Yoga Pack</span><span class="text-muted-foreground">6 of 10 left</span></div><div class="progress mt-2"><div style="width:60%"></div></div><p class="mt-2 text-xs text-muted-foreground">Expires Mar 14, 2027</p></div>
      <h4 class="mt-6 mb-2 text-sm font-medium">Booking history</h4>
      <div class="space-y-2">${hist.length ? hist.map((b) => `<button data-booking="${b.id}" class="flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:bg-muted/60"><span class="h-8 w-1 rounded-full" style="background:${b.service.color}"></span><div class="flex-1"><p class="text-sm font-medium">${b.service.name}</p><p class="text-xs text-muted-foreground">${fDate(b.start, { month: 'short', day: 'numeric', year: 'numeric' })} · ${b.provider.name}</p></div>${status(b.status)}</button>`).join('') : '<p class="text-sm text-muted-foreground">No bookings yet</p>'}</div>
      <h4 class="mt-6 mb-2 text-sm font-medium">Notes</h4>
      <textarea class="textarea" rows="3" placeholder="Add a private note…"></textarea>`;
    lucide.createIcons();
    openLayer('customer-drawer');
  }

  // ================= Booking forms =================
  const formFields = [
    { label: 'Full name', type: 'text', required: true, locked: true },
    { label: 'Email', type: 'email', required: true, locked: true },
    { label: 'Phone', type: 'phone', required: true },
    { label: 'Is this your first visit?', type: 'dropdown', required: false, options: ['Yes', 'No'] },
    { label: 'Focus areas', type: 'checkbox', required: false, options: ['Neck', 'Back', 'Legs'] },
    { label: 'Anything we should know?', type: 'long-text', required: false },
    { label: 'I agree to the cancellation policy', type: 'consent', required: true },
  ];
  const FIELD_TYPES = [['text', 'Short text', 'type'], ['long-text', 'Long text', 'align-left'], ['email', 'Email', 'at-sign'], ['phone', 'Phone', 'phone'], ['dropdown', 'Dropdown', 'list'], ['checkbox', 'Checkboxes', 'square-check'], ['radio', 'Radio', 'circle-dot'], ['file', 'File upload', 'paperclip'], ['consent', 'Consent', 'shield-check'], ['hidden', 'Hidden', 'eye-off']];
  views.forms = () => `
    ${pageHeader('Booking forms', 'Collect the right details and route each customer to the right service.', btn('Preview', 'eye', 'onclick="window.open(\'booking.html\')"') + btn('Save form', 'save', 'id="form-save"', ''))}
    <div class="grid gap-4 xl:grid-cols-5">
      <div class="card xl:col-span-3">${cardHead('Intake form', 'Deep Tissue Massage · reorder with the arrows')}
        <div class="card-content space-y-2" id="ff-list"></div>
        <div class="border-t p-4"><p class="mb-2 text-xs text-muted-foreground">Add a field</p><div class="flex flex-wrap gap-2" id="ff-add">${FIELD_TYPES.map(([t, l, ic]) => `<button data-add="${t}" class="btn btn-outline btn-sm"><i data-lucide="${ic}"></i>${l}</button>`).join('')}</div></div></div>
      <div class="space-y-4 xl:col-span-2">
        <div class="card">${cardHead('Routing rules', 'Send customers to a service, page or message', '<span class="badge badge-outline">AND / OR</span>')}<div class="card-content space-y-3 text-sm">
          ${[['Focus areas', 'contains', 'Back', 'AND', 'First visit', 'is', 'Yes', 'Physiotherapy Assessment'], ['Budget', 'is under', '$50', '', '', '', '', 'Virtual Wellness Consult'], ['Company size', 'is', '20+', 'OR', 'Request', 'is', 'Corporate', 'aurawellness.com/corporate']].map((r) => `<div class="rounded-lg border p-3"><div class="flex flex-wrap items-center gap-1.5"><span class="text-xs font-semibold text-muted-foreground">IF</span><code class="rounded bg-muted px-1.5 py-0.5 text-xs">${r[0]}</code><span class="text-xs text-muted-foreground">${r[1]}</span><code class="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">${r[2]}</code>${r[3] ? `<span class="text-xs font-semibold text-muted-foreground">${r[3]}</span><code class="rounded bg-muted px-1.5 py-0.5 text-xs">${r[4]}</code><span class="text-xs text-muted-foreground">${r[5]}</span><code class="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">${r[6]}</code>` : ''}</div><p class="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><i data-lucide="corner-down-right" class="h-3.5 w-3.5"></i>Route to <span class="font-medium text-foreground">${r[7]}</span></p></div>`).join('')}
          <div class="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">Fallback: show “We'll contact you within 24 hours”</div>
          <button class="btn btn-outline btn-sm w-full" onclick="UI.toast('Rule editor opened','info')"><i data-lucide="plus"></i>Add rule</button>
        </div></div>
        <div class="card">${cardHead('Prefilled & hidden fields', 'Fill fields from URL parameters')}<div class="card-content"><code class="block break-all rounded-md bg-muted p-3 text-xs">slotra.app/aura-wellness?name=Jane&email=jane@x.com&utm_source=newsletter</code></div></div>
      </div>
    </div>`;
  views.forms.after = () => {
    const icon = (t) => (FIELD_TYPES.find((f) => f[0] === t) || [0, 0, 'type'])[2];
    const draw = () => {
      $('#ff-list').innerHTML = formFields.map((f, i) => `<div class="group flex items-center gap-3 rounded-lg border p-3">
        <span class="flex h-8 w-8 items-center justify-center rounded-md bg-muted"><i data-lucide="${icon(f.type)}" class="h-4 w-4"></i></span>
        <div class="flex-1 min-w-0"><input value="${f.label}" data-label="${i}" class="w-full bg-transparent text-sm font-medium outline-none" ${f.locked ? 'readonly' : ''}><p class="text-xs text-muted-foreground">${f.type}${f.options ? ' · ' + f.options.join(', ') : ''}</p></div>
        <label class="flex items-center gap-2 text-xs text-muted-foreground">Required<span class="switch"><input type="checkbox" data-req="${i}" ${f.required ? 'checked' : ''} ${f.locked ? 'disabled' : ''}><span></span></span></label>
        <div class="flex"><button data-mv="${i}:-1" class="btn btn-ghost btn-icon btn-sm" aria-label="Move up"><i data-lucide="arrow-up"></i></button><button data-mv="${i}:1" class="btn btn-ghost btn-icon btn-sm" aria-label="Move down"><i data-lucide="arrow-down"></i></button>${f.locked ? '<span class="btn btn-ghost btn-icon btn-sm pointer-events-none text-muted-foreground"><i data-lucide="lock"></i></span>' : `<button data-del="${i}" class="btn btn-ghost btn-icon btn-sm text-destructive" aria-label="Delete"><i data-lucide="trash-2"></i></button>`}</div></div>`).join('');
      lucide.createIcons();
    };
    $('#ff-list').addEventListener('click', (e) => {
      const mv = e.target.closest('[data-mv]'), del = e.target.closest('[data-del]');
      if (mv) { const [i, d] = mv.dataset.mv.split(':').map(Number); const j = i + d; if (j >= 0 && j < formFields.length) { [formFields[i], formFields[j]] = [formFields[j], formFields[i]]; draw(); } }
      if (del) { formFields.splice(+del.dataset.del, 1); draw(); }
    });
    $('#ff-list').addEventListener('change', (e) => { if (e.target.dataset.req) formFields[+e.target.dataset.req].required = e.target.checked; });
    $('#ff-list').addEventListener('input', (e) => { if (e.target.dataset.label) formFields[+e.target.dataset.label].label = e.target.value; });
    $('#ff-add').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (!b) return; const t = FIELD_TYPES.find((f) => f[0] === b.dataset.add); formFields.splice(formFields.length - 1, 0, { label: 'New ' + t[1].toLowerCase() + ' field', type: t[0], required: false }); draw(); });
    $('#form-save').addEventListener('click', () => toast('Booking form saved'));
    draw();
  };

  // ================= Booking pages =================
  views.pages = () => `
    ${pageHeader('Booking pages & links', 'Brand your public page and add booking to any website.', btn('Open live page', 'external-link', 'onclick="window.open(\'booking.html\')"') + btn('Publish changes', 'rocket', 'onclick="UI.toast(\'Changes published\')"', ''))}
    <div class="grid gap-4 xl:grid-cols-5">
      <div class="card xl:col-span-2">${cardHead('Branding & SEO')}<div class="card-content space-y-4 text-sm">
        <div class="grid gap-2"><label class="label">Accent colour</label><div class="flex gap-2" id="brand-colors">${['#171717', '#2563eb', '#16a34a', '#e11d48', '#ea580c', '#7c3aed'].map((c, i) => `<button data-c="${c}" class="h-8 w-8 rounded-full ring-offset-2 ring-offset-background ${i === 0 ? 'ring-2 ring-ring' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
        <div class="grid gap-2"><label class="label">Layout</label><div class="tabs-list w-full" id="layout-pick">${['Classic', 'Split', 'Minimal'].map((l, i) => `<button class="tabs-trigger flex-1" data-state="${i ? '' : 'active'}">${l}</button>`).join('')}</div></div>
        <div class="grid gap-2"><label class="label">Headline</label><input id="pg-headline" class="input" value="Book your moment of calm"></div>
        <div class="grid gap-2"><label class="label">SEO title</label><input class="input" value="Aura Wellness Studio | Massage & Physio in SF"></div>
        <div class="grid gap-2"><label class="label">Meta description</label><textarea rows="2" class="textarea">Book massage, physiotherapy, yoga and facials online in San Francisco.</textarea></div>
        <div class="separator"></div>
        ${[['Show reviews', true], ['Show gallery', true], ['Show FAQs', false], ['Remove Slotra branding', true]].map(([l, on]) => `<label class="flex items-center justify-between"><span class="label">${l}</span><span class="switch"><input type="checkbox" ${on ? 'checked' : ''}><span></span></span></label>`).join('')}
        <div class="separator"></div>
        <div class="grid gap-2"><label class="label">Custom domain</label><div class="flex gap-2"><input class="input" value="book.aurawellness.com"><span class="status status-active shrink-0 self-center">Verified</span></div></div>
      </div></div>
      <div class="space-y-4 xl:col-span-3">
        <div class="card overflow-hidden"><div class="flex items-center gap-2 border-b bg-muted/40 px-4 h-10"><span class="h-2.5 w-2.5 rounded-full bg-foreground/15"></span><span class="h-2.5 w-2.5 rounded-full bg-foreground/15"></span><span class="h-2.5 w-2.5 rounded-full bg-foreground/15"></span><span class="ml-2 flex-1 truncate text-xs font-mono text-muted-foreground">book.aurawellness.com</span><div class="tabs-list !h-7" id="pv-device"><button data-w="100%" class="tabs-trigger !px-2" data-state="active" aria-label="Desktop"><i data-lucide="monitor"></i></button><button data-w="380px" class="tabs-trigger !px-2" aria-label="Mobile"><i data-lucide="smartphone"></i></button></div></div>
          <div class="grid place-items-center bg-muted/30 p-6"><div id="pv" class="w-full overflow-hidden rounded-lg border bg-background transition-all duration-300">
            <div class="p-6"><div class="flex items-center gap-3"><span id="pv-logo" class="flex h-10 w-10 items-center justify-center rounded-md text-white" style="background:#171717"><i data-lucide="flower-2" class="h-5 w-5"></i></span><div><p class="font-semibold" id="pv-headline">Book your moment of calm</p><p class="text-xs text-muted-foreground">Aura Wellness Studio · San Francisco</p></div></div>
              <div class="mt-5 grid gap-2 sm:grid-cols-2">${services.slice(0, 4).map((s) => `<div class="flex items-center gap-3 rounded-md border p-3"><i data-lucide="${s.icon}" class="h-4 w-4 text-muted-foreground"></i><div class="flex-1"><p class="text-xs font-medium">${s.name}</p><p class="text-[11px] text-muted-foreground">${s.duration} min · ${s.price ? '$' + s.price : 'Free'}</p></div></div>`).join('')}</div>
              <button id="pv-btn" class="mt-5 w-full rounded-md py-2 text-sm font-medium text-white" style="background:#171717">Book now</button></div>
          </div></div></div>
        <div class="card">${cardHead('Embed on your website', '', '<div class="tabs-list !h-8" id="embed-tabs"><button data-e="inline" class="tabs-trigger !text-xs" data-state="active">Inline</button><button data-e="popup" class="tabs-trigger !text-xs">Popup</button><button data-e="floating" class="tabs-trigger !text-xs">Floating</button><button data-e="wordpress" class="tabs-trigger !text-xs">WordPress</button></div>')}
          <div class="card-content"><pre class="overflow-x-auto rounded-md bg-muted p-4 text-xs"><code id="embed-code" class="font-mono"></code></pre><div class="mt-3 flex items-center justify-between gap-2"><p class="text-xs text-muted-foreground">Redirect after booking: aurawellness.com/thank-you</p><button id="copy-embed" class="btn btn-outline btn-sm"><i data-lucide="copy"></i>Copy</button></div></div></div>
        <div class="card">${cardHead('Shareable links', '', '<button id="gen-link" class="btn btn-outline btn-sm"><i data-lucide="plus"></i>One-time link</button>')}<div class="divide-y border-t text-sm" id="links"></div></div>
      </div>
    </div>`;
  views.pages.after = () => {
    const EMBEDS = {
      inline: '<div class="slotra-inline" data-url="https://book.aurawellness.com" style="min-height:680px"></div>\n<script src="https://cdn.slotra.app/embed.js" async></script>',
      popup: '<button data-slotra-popup="https://book.aurawellness.com/deep-tissue">Book a massage</button>\n<script src="https://cdn.slotra.app/embed.js" async></script>',
      floating: '<script src="https://cdn.slotra.app/embed.js" async\n  data-slotra-floating="https://book.aurawellness.com"\n  data-text="Book now" data-position="bottom-right"></script>',
      wordpress: '[slotra url="https://book.aurawellness.com" type="inline" height="680"]\n\n// Install the "Slotra Booking" plugin, then paste your API key in Settings → Slotra',
    };
    let embed = 'inline';
    const drawEmbed = () => { $('#embed-code').textContent = EMBEDS[embed]; $$('#embed-tabs button').forEach((b) => (b.dataset.state = b.dataset.e === embed ? 'active' : '')); };
    $('#embed-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (b) { embed = b.dataset.e; drawEmbed(); } });
    $('#copy-embed').addEventListener('click', () => { navigator.clipboard?.writeText(EMBEDS[embed]); toast('Embed code copied', 'info'); });
    drawEmbed();
    $('#brand-colors').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $$('#brand-colors button').forEach((x) => x.classList.toggle('ring-2', x === b)); $$('#brand-colors button').forEach((x) => x.classList.toggle('ring-ring', x === b)); $('#pv-logo').style.background = b.dataset.c; $('#pv-btn').style.background = b.dataset.c; });
    $('#pg-headline').addEventListener('input', (e) => ($('#pv-headline').textContent = e.target.value || ' '));
    $$('#layout-pick button').forEach((b) => b.addEventListener('click', () => $$('#layout-pick button').forEach((x) => (x.dataset.state = x === b ? 'active' : ''))));
    $('#pv-device').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (!b) return; $('#pv').style.maxWidth = b.dataset.w; $$('#pv-device button').forEach((x) => (x.dataset.state = x === b ? 'active' : '')); });
    const links = [['Main booking page', 'book.aurawellness.com', 'globe', 'Public'], ['Deep Tissue Massage', 'book.aurawellness.com/deep-tissue', 'layers', 'Service'], ['Book with Maya Chen', 'book.aurawellness.com/maya', 'user', 'Employee']];
    const drawLinks = () => { $('#links').innerHTML = links.map(([n, u, ic, t]) => `<div class="flex items-center gap-3 px-6 py-3"><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i><div class="flex-1 min-w-0"><p class="font-medium">${n}</p><p class="truncate text-xs text-muted-foreground font-mono">${u}</p></div><span class="badge badge-outline font-medium">${t}</span><button data-copy="https://${u}" class="btn btn-ghost btn-icon btn-sm" aria-label="Copy"><i data-lucide="copy"></i></button></div>`).join(''); lucide.createIcons(); };
    $('#gen-link').addEventListener('click', () => { links.push(['One-time link', 'book.aurawellness.com/x/' + Math.random().toString(36).slice(2, 10), 'key-round', 'Single use']); drawLinks(); toast('One-time link created', 'info'); });
    drawLinks();
  };

  // ================= Payments =================
  views.payments = () => {
    const gross = transactions.filter((t) => t.status === 'succeeded').reduce((s, t) => s + t.amount, 0);
    return `
    ${pageHeader('Payments', 'Transactions, refunds, invoices, packages and subscriptions.', btn('Export', 'download', 'id="tx-export"') + btn('New package', 'package-plus', 'onclick="UI.toast(\'Package editor opened\',\'info\')"', ''))}
    <div class="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      ${[['Gross volume', money(gross * 18), 'trending-up', '+12% from last month'], ['Monthly recurring', money(subscriptions.reduce((s, x) => s + x.mrr, 0)), 'repeat', `${subscriptions.reduce((s, x) => s + x.subscribers, 0)} active subscribers`], ['Refunded', money(transactions.filter((t) => t.status === 'refunded').reduce((s, t) => s + t.amount, 0)), 'undo-2', 'Last 30 days'], ['Failed payments', transactions.filter((t) => t.status === 'failed').length, 'triangle-alert', 'Recovery emails sent']].map(([l, v, ic, d]) => `<div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">${l}</p><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold">${v}</p><p class="text-xs text-muted-foreground">${d}</p></div></div>`).join('')}
    </div>
    <div class="grid gap-4 xl:grid-cols-3">
      <div class="card overflow-hidden xl:col-span-2">${cardHead('Transactions', 'Most recent first', '<div class="tabs-list !h-8" id="tx-filter"><button data-s="" class="tabs-trigger !text-xs" data-state="active">All</button><button data-s="succeeded" class="tabs-trigger !text-xs">Succeeded</button><button data-s="failed" class="tabs-trigger !text-xs">Failed</button><button data-s="refunded" class="tabs-trigger !text-xs">Refunded</button></div>')}
        <div class="overflow-x-auto border-t"><table class="table min-w-[640px]"><thead><tr><th>Transaction</th><th>Customer</th><th>Gateway</th><th class="text-right">Amount</th><th>Status</th><th class="text-right"></th></tr></thead><tbody id="tx-rows"></tbody></table></div></div>
      <div class="space-y-4">
        <div class="card">${cardHead('Session packages')}<div class="card-content space-y-3">${packages.map((p) => `<div class="rounded-lg border p-3"><div class="flex justify-between text-sm font-medium"><span>${p.name}</span><span>${money(p.price)}</span></div><p class="mt-0.5 text-xs text-muted-foreground">${p.sessions} sessions · valid ${p.validity}</p><div class="mt-2 flex justify-between text-xs"><span class="text-muted-foreground">${p.sold} sold</span><span>${p.active} active</span></div></div>`).join('')}</div></div>
        <div class="card">${cardHead('Subscriptions')}<div class="card-content space-y-4">${subscriptions.map((s) => `<div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-md border"><i data-lucide="repeat" class="h-4 w-4"></i></span><div class="flex-1"><p class="text-sm font-medium">${s.name}</p><p class="text-xs text-muted-foreground">${money(s.price)}/${s.cycle} · ${s.subscribers} members</p></div><p class="text-sm font-semibold tabular-nums">${money(s.mrr)}<span class="text-xs font-normal text-muted-foreground">/mo</span></p></div>`).join('')}</div></div>
      </div>
    </div>`;
  };
  views.payments.after = () => {
    let f = '';
    const draw = () => {
      $('#tx-rows').innerHTML = transactions.filter((t) => !f || t.status === f).map((t) => `<tr><td><p class="font-mono text-xs">${t.id}</p><p class="text-xs text-muted-foreground">${fDate(t.date)} · ${t.booking}</p></td><td><div class="flex items-center gap-2">${avatar(t.customer.name, 'h-7 w-7 text-[10px]')}${t.customer.name}</div></td><td class="text-muted-foreground">${t.gateway}</td><td class="text-right font-medium tabular-nums">${money(t.amount)}</td><td><span class="status status-${t.status} capitalize">${t.status}</span></td>
        <td class="text-right whitespace-nowrap"><button class="btn btn-ghost btn-icon btn-sm" title="Download invoice" onclick="UI.toast('Invoice downloaded','info')"><i data-lucide="file-down"></i></button>${t.status === 'succeeded' ? `<button class="btn btn-ghost btn-icon btn-sm" title="Refund" data-refund="${t.id}"><i data-lucide="undo-2"></i></button>` : ''}</td></tr>`).join('');
      lucide.createIcons();
    };
    $('#tx-filter').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; f = b.dataset.s; $$('#tx-filter button').forEach((x) => (x.dataset.state = x === b ? 'active' : '')); draw(); });
    $('#tx-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-refund]'); if (!b) return; const t = transactions.find((x) => x.id === b.dataset.refund); if (confirm(`Refund ${money(t.amount)} to ${t.customer.name}?`)) { t.status = 'refunded'; draw(); toast('Refund started. The provider will confirm it by webhook.', 'info'); } });
    $('#tx-export').addEventListener('click', () => downloadCSV('transactions.csv', [['ID', 'Booking', 'Customer', 'Gateway', 'Amount', 'Status', 'Date'], ...transactions.map((t) => [t.id, t.booking, t.customer.name, t.gateway, t.amount, t.status, t.date.toISOString()])]));
    draw();
  };

  // ================= Automation =================
  const ACTION_ICON = { Email: 'mail', SMS: 'message-square', WhatsApp: 'message-circle', Webhook: 'webhook' };
  views.workflows = () => `
    ${pageHeader('Automation', 'Send messages and call webhooks automatically when bookings or payments change.', btn('Templates', 'file-text', 'onclick="UI.toast(\'Template editor opened\',\'info\')"') + btn('New workflow', 'plus', 'onclick="UI.toast(\'Workflow builder opened\',\'info\')"', ''))}
    <div class="grid gap-4 xl:grid-cols-3">
      <div class="space-y-3 xl:col-span-2" id="wf-list">
        ${workflows.map((w) => `<div class="card ${w.active ? '' : 'opacity-60'}" data-wf-card><div class="card-header flex-row items-start justify-between space-y-0 pb-4"><div class="space-y-1"><p class="card-title">${w.name}</p><p class="card-description">${w.runs.toLocaleString()} runs · ${w.success}% success</p></div><label class="switch"><input type="checkbox" data-wf="${w.id}" ${w.active ? 'checked' : ''}><span></span></label></div>
          <div class="card-content flex items-center gap-2 overflow-x-auto">
            <div class="flex shrink-0 items-center gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm"><i data-lucide="zap" class="h-4 w-4"></i><span><span class="block text-[10px] uppercase tracking-wide text-muted-foreground">When</span>${w.trigger}</span></div>
            ${w.actions.map((a) => `<i data-lucide="arrow-right" class="h-4 w-4 shrink-0 text-muted-foreground"></i><div class="flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-sm"><i data-lucide="${ACTION_ICON[a]}" class="h-4 w-4"></i><span><span class="block text-[10px] uppercase tracking-wide text-muted-foreground">Then</span>Send ${a}</span></div>`).join('')}
            <button class="btn btn-ghost btn-icon btn-sm shrink-0 border border-dashed" aria-label="Add step"><i data-lucide="plus"></i></button>
          </div></div>`).join('')}
      </div>
      <div class="space-y-4">
        <div class="card">${cardHead('Email template', '24h reminder')}<div class="card-content"><div class="rounded-md border p-4 text-sm"><p class="font-medium">Hi {{customer.first_name}},</p><p class="mt-2 text-muted-foreground">This is a reminder that your <b class="text-foreground">{{service.name}}</b> with {{provider.name}} is on <b class="text-foreground">{{booking.date}}</b> at <b class="text-foreground">{{booking.time}}</b>.</p><span class="btn btn-sm mt-4 pointer-events-none">Manage booking</span></div>
          <div class="mt-3 flex flex-wrap gap-1.5">${['customer.first_name', 'service.name', 'booking.date', 'booking.time', 'provider.name', 'booking.manage_url'].map((v) => `<code class="rounded bg-muted px-1.5 py-0.5 text-[11px] font-mono">{{${v}}}</code>`).join('')}</div></div></div>
        <div class="card">${cardHead('Execution log')}<div class="divide-y border-t text-sm">${[['24h reminder', 'Email → emma.wilson@mail.com', 'ok', '2m'], ['24h reminder', 'SMS → +1 415 555 1037', 'ok', '2m'], ['Payment failed recovery', 'Email → ravi.iyer@mail.com', 'retry', '14m'], ['No-show follow-up', 'Webhook → crm.example.com', 'ok', '1h'], ['Feedback request', 'Email → leah.cohen@mail.com', 'ok', '2h']].map(([w, d, s, t]) => `<div class="flex items-center gap-3 px-6 py-3"><span class="h-2 w-2 rounded-full ${s === 'ok' ? 'bg-success' : 'bg-warning'}"></span><div class="flex-1 min-w-0"><p class="font-medium">${w}</p><p class="truncate text-xs text-muted-foreground">${d}</p></div><span class="text-xs text-muted-foreground whitespace-nowrap">${s === 'retry' ? 'Retry 2/3 · ' : ''}${t}</span></div>`).join('')}</div></div>
      </div>
    </div>`;
  views.workflows.after = () => {
    $('#wf-list').addEventListener('change', (e) => { const w = workflows.find((x) => x.id === e.target.dataset.wf); if (!w) return; w.active = e.target.checked; e.target.closest('[data-wf-card]').classList.toggle('opacity-60', !w.active); toast(`"${w.name}" ${w.active ? 'turned on' : 'paused'}`, 'info'); });
  };

  // ================= Analytics =================
  views.analytics = () => `
    ${pageHeader('Analytics', 'Bookings, revenue, conversion and team performance.', '<select class="select !h-8 !w-auto"><option>Last 30 days</option><option>Last 90 days</option><option>This year</option></select>' + btn('Export CSV', 'download', 'id="an-export"'))}
    <div class="mb-4 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">${[['Total', bookings.length], ...Object.entries(LABEL).filter(([k]) => k !== 'rejected').map(([k, l]) => [l, bookings.filter((b) => b.status === k).length])].map(([l, v]) => `<div class="card p-4"><p class="text-xs text-muted-foreground">${l}</p><p class="mt-1 text-2xl font-bold" data-count="${v}">0</p></div>`).join('')}</div>
    <div class="grid gap-4 xl:grid-cols-2">
      <div class="card">${cardHead('Booking funnel', 'Page view → confirmed booking')}<div class="card-content space-y-3" id="funnel"></div></div>
      <div class="card">${cardHead('Traffic sources', 'From UTM parameters')}<div class="card-content h-64"><canvas id="src-chart"></canvas></div></div>
      <div class="card">${cardHead('Revenue by service')}<div class="card-content h-72"><canvas id="svc-chart"></canvas></div></div>
      <div class="card">${cardHead('Busiest hours', 'Bookings per hour of the week')}<div class="card-content" id="heat"></div></div>
    </div>
    <div class="card mt-4 overflow-hidden">${cardHead('Team performance')}<div class="overflow-x-auto border-t"><table class="table min-w-[640px]"><thead><tr><th>Provider</th><th class="text-right">Bookings</th><th class="text-right">Completed</th><th class="text-right">No-shows</th><th class="text-right">Revenue</th><th class="w-48">Utilisation</th></tr></thead><tbody>${team.map((t) => { const m = bookings.filter((b) => b.provider.id === t.id); return `<tr><td><div class="flex items-center gap-2">${avatar(t.name, 'h-7 w-7 text-[10px]')}<span class="font-medium">${t.name}</span></div></td><td class="text-right tabular-nums">${m.length}</td><td class="text-right tabular-nums">${m.filter((b) => b.status === 'completed').length}</td><td class="text-right tabular-nums">${m.filter((b) => b.status === 'noshow').length}</td><td class="text-right tabular-nums">${money(m.filter((b) => b.paid === 'paid').reduce((s, b) => s + b.amount, 0))}</td><td><div class="progress !h-1.5"><div style="width:${t.utilization}%"></div></div></td></tr>`; }).join('')}</tbody></table></div></div>`;
  views.analytics.after = () => {
    const steps = [['Page views', 12840], ['Service selected', 6210], ['Time selected', 3920], ['Details completed', 2870], ['Booking confirmed', 2412]];
    $('#funnel').innerHTML = steps.map(([l, v], i) => `<div><div class="mb-1 flex justify-between text-sm"><span class="text-muted-foreground">${l}</span><span class="font-medium tabular-nums">${v.toLocaleString()}${i ? ` <span class="text-xs text-muted-foreground">(${Math.round((v / steps[0][1]) * 100)}%)</span>` : ''}</span></div><div class="h-7 overflow-hidden rounded-md bg-muted"><div class="h-full rounded-md bg-primary transition-all duration-700" style="width:0;opacity:${1 - i * 0.14}" data-w="${(v / steps[0][1]) * 100}%"></div></div></div>`).join('');
    requestAnimationFrame(() => $$('#funnel [data-w]').forEach((el) => (el.style.width = el.dataset.w)));
    const cc = chartColors();
    charts.push(new Chart($('#src-chart'), { type: 'doughnut', data: { labels: ['Instagram', 'Google', 'Direct', 'Newsletter', 'WordPress embed'], datasets: [{ data: [32, 26, 18, 14, 10], backgroundColor: cc, borderWidth: 2, borderColor: cssVar('card') }] }, options: { maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'right' } } } }));
    charts.push(new Chart($('#svc-chart'), { type: 'bar', data: { labels: services.map((s) => s.name.split(' ').slice(0, 2).join(' ')), datasets: [{ label: 'Revenue', data: services.map((s) => s.price * s.bookings), backgroundColor: cssVar('foreground', 0.85), hoverBackgroundColor: cssVar('foreground'), borderRadius: 4, barPercentage: 0.6 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: (v) => '$' + v / 1000 + 'k' }, border: { display: false } }, y: { grid: { display: false } } } } }));
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
    $('#heat').innerHTML = `<div class="grid gap-1" style="grid-template-columns:36px repeat(${hours.length},1fr)"><span></span>${hours.map((h) => `<span class="text-center text-[10px] text-muted-foreground">${h}</span>`).join('')}${days.map((d, di) => `<span class="self-center text-xs text-muted-foreground">${d}</span>${hours.map((h) => { const v = Math.max(0.06, Math.min(1, 0.3 + Math.sin(h / 2 + di) * 0.35 + (h >= 17 ? 0.35 : 0) + (di === 5 && h < 13 ? 0.3 : 0))); return `<span class="aspect-square rounded-sm" style="background:hsl(var(--foreground) / ${v.toFixed(2)})" title="${d} ${h}:00 · ${Math.round(v * 40)} bookings"></span>`; }).join('')}`).join('')}</div>`;
    $('#an-export').addEventListener('click', () => downloadCSV('team-performance.csv', [['Provider', 'Bookings', 'Completed', 'No-shows'], ...team.map((t) => { const m = bookings.filter((b) => b.provider.id === t.id); return [t.name, m.length, m.filter((b) => b.status === 'completed').length, m.filter((b) => b.status === 'noshow').length]; })]));
  };

  // ================= Integrations =================
  let intCat = 'All';
  views.integrations = () => `
    ${pageHeader('Integrations', 'Connect calendars, video, payments, CRM and automation tools.')}
    <div class="mb-4 overflow-x-auto"><div class="tabs-list" id="int-cats">${['All', ...new Set(integrations.map((i) => i.cat))].map((c) => `<button data-c="${c}" class="tabs-trigger">${c}</button>`).join('')}</div></div>
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" id="int-grid"></div>`;
  views.integrations.after = () => {
    const draw = () => {
      $$('#int-cats button').forEach((b) => (b.dataset.state = b.dataset.c === intCat ? 'active' : ''));
      $('#int-grid').innerHTML = integrations.filter((i) => intCat === 'All' || i.cat === intCat).map((i) => `<div class="card flex flex-col fade-in">
        <div class="card-header flex-row items-start justify-between space-y-0"><span class="flex h-10 w-10 items-center justify-center rounded-md border"><i data-lucide="${i.icon}" class="h-5 w-5"></i></span>${i.connected ? '<span class="status status-active">Connected</span>' : ''}</div>
        <div class="card-content flex-1"><p class="font-semibold">${i.name}</p><p class="text-sm text-muted-foreground">${i.cat}</p></div>
        <div class="card-footer"><button data-int="${i.name}" class="btn ${i.connected ? 'btn-outline' : ''} btn-sm w-full">${i.connected ? 'Disconnect' : 'Connect'}</button></div></div>`).join('');
      lucide.createIcons();
    };
    $('#int-cats').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { intCat = b.dataset.c; draw(); } });
    $('#int-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-int]'); if (!b) return;
      const i = integrations.find((x) => x.name === b.dataset.int);
      if (i.connected) { i.connected = false; toast(`${i.name} disconnected`, 'warn'); draw(); }
      else { b.disabled = true; b.innerHTML = '<i data-lucide="loader-circle" class="animate-spin"></i>Connecting…'; lucide.createIcons(); setTimeout(() => { i.connected = true; toast(`${i.name} connected`); draw(); }, 900); }
    });
    draw();
  };

  // ================= Settings =================
  let setTab = 'workspace';
  const PERMS = ['View bookings', 'Manage bookings', 'Manage services', 'View customers', 'Export customers', 'View reports', 'Manage payments', 'Manage settings'];
  const ROLE_PERMS = { Owner: [1, 1, 1, 1, 1, 1, 1, 1], Admin: [1, 1, 1, 1, 1, 1, 0, 0], Employee: [1, 1, 0, 1, 0, 0, 0, 0], Receptionist: [1, 1, 0, 1, 0, 0, 0, 0] };
  views.settings = () => `
    ${pageHeader('Settings', 'Workspace profile, roles, regional settings, developer access and security.')}
    <div class="separator mb-6"></div>
    <div class="grid gap-6 lg:grid-cols-5">
      <nav class="space-y-0.5 lg:col-span-1" id="set-tabs">${[['workspace', 'Workspace', 'building-2'], ['roles', 'Roles & permissions', 'shield'], ['regional', 'Language & time', 'globe'], ['api', 'API & webhooks', 'code'], ['security', 'Security & privacy', 'lock']].map(([id, l, ic]) => `<button data-st="${id}" class="sidebar-btn"><i data-lucide="${ic}"></i>${l}</button>`).join('')}</nav>
      <div class="lg:col-span-4 max-w-3xl" id="set-body"></div>
    </div>`;
  views.settings.after = () => {
    const sw = (on, dis = '') => `<span class="switch"><input type="checkbox" ${on ? 'checked' : ''} ${dis}><span></span></span>`;
    const T = {
      workspace: () => `<div class="card">${cardHead('Workspace profile', 'Shown on your booking page and in emails.')}<form class="card-content grid gap-4 sm:grid-cols-2" onsubmit="event.preventDefault();UI.toast('Workspace saved')">
        <div class="sm:col-span-2 flex items-center gap-4"><span class="flex h-16 w-16 items-center justify-center rounded-lg bg-primary text-primary-foreground"><i data-lucide="flower-2" class="h-7 w-7"></i></span><div><button type="button" class="btn btn-outline btn-sm">Upload logo</button><p class="mt-1 text-xs text-muted-foreground">PNG or SVG, up to 2 MB</p></div></div>
        ${[['Business name', 'Aura Wellness Studio'], ['Website', 'https://aurawellness.com'], ['Email', 'hello@aurawellness.com'], ['Phone', '+1 (415) 555-0199']].map(([l, v]) => `<div class="grid gap-2"><label class="label">${l}</label><input class="input" value="${v}"></div>`).join('')}
        <div class="sm:col-span-2 grid gap-2"><label class="label">Address</label><input class="input" value="221 Harbor St, San Francisco, CA 94105"></div>
        <div class="sm:col-span-2 grid gap-2"><label class="label">Description</label><textarea rows="3" class="textarea">A calm studio for restorative massage, physiotherapy, yoga and skincare.</textarea></div>
        <div class="sm:col-span-2 flex justify-end"><button class="btn">Save changes</button></div></form></div>
        <div class="card mt-4 border-destructive/50">${cardHead('Danger zone', 'Deactivating hides your booking page and stops new bookings. Existing data is kept.')}<div class="card-footer"><button class="btn btn-destructive btn-sm" onclick="UI.toast('A confirmation email was sent to the workspace owner','warn')">Deactivate workspace</button></div></div>`,
      roles: () => `<div class="card overflow-hidden">${cardHead('Permissions', 'Every permission is also enforced on the server. Hiding a menu item is not enough.', '<button class="btn btn-outline btn-sm" onclick="UI.toast(\'Custom role created\',\'info\')"><i data-lucide="plus"></i>Custom role</button>')}
        <div class="overflow-x-auto border-t"><table class="table min-w-[560px]"><thead><tr><th>Permission</th>${Object.keys(ROLE_PERMS).map((r) => `<th class="text-center">${r}</th>`).join('')}</tr></thead><tbody>${PERMS.map((p, i) => `<tr><td>${p}</td>${Object.entries(ROLE_PERMS).map(([r, v]) => `<td class="text-center"><input type="checkbox" class="checkbox" ${v[i] ? 'checked' : ''} ${r === 'Owner' ? 'disabled' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`,
      regional: () => `<div class="card">${cardHead('Language & time', 'How times and dates appear to you and your customers.')}<div class="card-content grid gap-4 sm:grid-cols-2">${[['Default time zone', ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'UTC']], ['Booking page languages', ['English, Spanish', 'English only', 'English, Hindi, French']], ['Time format', ['12-hour (2:30 PM)', '24-hour (14:30)']], ['First day of the week', ['Monday', 'Sunday', 'Saturday']], ['Date format', ['Oct 31, 2026', '31/10/2026', '2026-10-31']], ['Currency', ['USD $', 'EUR €', 'INR ₹', 'GBP £']]].map(([l, o]) => `<div class="grid gap-2"><label class="label">${l}</label><select class="select">${o.map((x) => `<option>${x}</option>`).join('')}</select></div>`).join('')}
        <label class="sm:col-span-2 flex items-center justify-between gap-4 rounded-lg border p-4"><span><span class="block text-sm font-medium">Detect the visitor's time zone</span><span class="text-xs text-muted-foreground">Appointments are stored in UTC with their IANA time zone</span></span>${sw(true)}</label></div></div>`,
      api: () => `<div class="space-y-4"><div class="card">${cardHead('API keys', 'Scoped keys for the REST API.', '<button id="new-key" class="btn btn-sm"><i data-lucide="key-round"></i>Create key</button>')}<div class="divide-y border-t text-sm">${[['Production website', 'sk_live_••••4f2a', 'bookings:read, availability:read', 'Never'], ['Zapier', 'sk_live_••••91bc', 'bookings:write, webhooks', 'Mar 1, 2027']].map(([n, k, s, e]) => `<div class="flex flex-wrap items-center gap-3 px-6 py-3" data-key><div class="flex-1 min-w-[160px]"><p class="font-medium">${n}</p><p class="font-mono text-xs text-muted-foreground">${k}</p></div><code class="rounded bg-muted px-1.5 py-0.5 text-[11px]">${s}</code><span class="text-xs text-muted-foreground">Expires ${e}</span><button class="btn btn-ghost btn-sm text-destructive" onclick="this.closest('[data-key]').remove();UI.toast('API key revoked','warn')">Revoke</button></div>`).join('')}</div></div>
        <div class="card">${cardHead('Webhooks', 'Signed with HMAC-SHA256. Failed deliveries are retried 3 times.')}<div class="card-content space-y-3 text-sm"><div class="rounded-lg border p-4"><div class="flex items-center justify-between gap-2"><code class="truncate text-xs">https://crm.aurawellness.com/hooks/slotra</code><span class="status status-active">Active</span></div><div class="mt-3 flex flex-wrap gap-1.5">${['booking.created', 'booking.cancelled', 'booking.rescheduled', 'payment.succeeded'].map((e) => `<code class="rounded bg-muted px-1.5 py-0.5 text-[11px]">${e}</code>`).join('')}</div></div>
          <p class="pt-1 text-xs font-medium text-muted-foreground">Recent deliveries</p>${[['booking.created', 200, '120 ms'], ['payment.succeeded', 200, '98 ms'], ['booking.cancelled', 500, 'retrying']].map(([e, c, t]) => `<div class="flex items-center gap-3 text-xs"><span class="badge ${c === 200 ? 'badge-outline' : 'badge-destructive'} font-mono">${c}</span><code class="flex-1">${e}</code><span class="text-muted-foreground">${t}</span></div>`).join('')}</div></div>
        <div class="card"><div class="card-header flex-row items-center gap-4 space-y-0"><span class="flex h-10 w-10 items-center justify-center rounded-md border"><i data-lucide="bot" class="h-5 w-5"></i></span><div class="flex-1"><p class="card-title flex items-center gap-2">MCP server for AI assistants <span class="badge badge-secondary">Coming soon</span></p><p class="card-description mt-1.5">Let approved AI assistants check availability and manage bookings with scoped access.</p></div><button class="btn btn-outline btn-sm" onclick="UI.toast('You\\'re on the waitlist','info')">Join waitlist</button></div></div></div>`,
      security: () => `<div class="card">${cardHead('Security & privacy')}<div class="divide-y border-t">${[['Two-factor authentication', 'Ask for an authenticator code when signing in', true], ['Login rate limiting', 'Lock an account for 15 minutes after 5 failed attempts', true], ['Session timeout', 'Sign out after 12 hours of inactivity', true], ['Restrict file downloads', 'Only assigned staff can download customer attachments', true], ['Daily backups', 'Database and files, kept for 30 days', true], ['Data retention', 'Delete inactive customer data after 3 years', false]].map(([t, d, on]) => `<label class="flex cursor-pointer items-center justify-between gap-4 px-6 py-4"><span><span class="block text-sm font-medium">${t}</span><span class="text-xs text-muted-foreground">${d}</span></span>${sw(on)}</label>`).join('')}</div>
        <div class="card-footer gap-2 border-t pt-4"><button class="btn btn-outline btn-sm" onclick="UI.toast('Export started. We\\'ll email you a download link.','info')"><i data-lucide="database"></i>Export all data</button><button class="btn btn-outline btn-sm" onclick="UI.toast('Audit log opened','info')"><i data-lucide="scroll-text"></i>Audit log</button></div></div>`,
    };
    const draw = () => {
      $$('#set-tabs [data-st]').forEach((b) => b.classList.toggle('active', b.dataset.st === setTab));
      $('#set-body').innerHTML = `<div class="fade-in">${T[setTab]()}</div>`;
      $('#new-key')?.addEventListener('click', () => { const k = 'sk_live_' + [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join(''); navigator.clipboard?.writeText(k); toast('New key created and copied. It is only shown once.', 'info'); });
      lucide.createIcons();
    };
    $('#set-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) { setTab = b.dataset.st; draw(); } });
    draw();
  };

  // ================= Router =================
  const TITLES = Object.fromEntries(NAV.flatMap(([g, items]) => items.map(([id, l]) => [id, [g, l]])));
  let current = 'dashboard';
  function route(keepScroll = false) {
    const id = location.hash.slice(1) || 'dashboard';
    current = views[id] ? id : 'dashboard';
    destroyCharts(); chartTheme();
    renderNav(current);
    $('#crumb-group').textContent = TITLES[current][0];
    $('#page-title').textContent = TITLES[current][1];
    document.title = `${TITLES[current][1]} — Slotra`;
    $('#view').innerHTML = `<div class="fade-in">${views[current]()}</div>`;
    views[current].after?.();
    lucide.createIcons();
    UI.initCounters($('#view'));
    closeSidebar();
    if (!keepScroll) window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', () => route());
  document.addEventListener('themechange', () => route(true)); // re-draw charts with the new theme colours

  // ---------- Global delegation ----------
  document.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]');
    if (act) { e.stopPropagation(); return handleAction(act.dataset.act, act.dataset.id); }
    const cust = e.target.closest('[data-customer]'); if (cust) return openCustomer(cust.dataset.customer);
    const bkEl = e.target.closest('[data-booking]'); if (bkEl) return openBooking(bkEl.dataset.booking);
    const copy = e.target.closest('[data-copy]'); if (copy) { navigator.clipboard?.writeText(copy.dataset.copy); return toast('Link copied', 'info'); }
    if (e.target.closest('[data-new-service]')) { $('#sm-title').textContent = 'New service'; $('#service-form').reset(); delete $('#service-form').dataset.edit; }
    const edit = e.target.closest('[data-edit-service]');
    if (edit) { const s = services.find((x) => x.id === edit.dataset.editService); const f = $('#service-form'); f.dataset.edit = s.id; f.name.value = s.name; f.duration.value = s.duration; f.price.value = s.price; f.type.value = s.type; $('#sm-title').textContent = 'Edit service'; openLayer('service-modal'); }
    const dup = e.target.closest('[data-dup-service]');
    if (dup) { const s = services.find((x) => x.id === dup.dataset.dupService); services.push({ ...s, id: 's' + Date.now(), name: s.name + ' (copy)', bookings: 0 }); route(true); toast('Service duplicated', 'info'); }
  });

  $$('.ws-opt').forEach((o) => o.addEventListener('click', () => { $('#ws-name').textContent = o.textContent.replace(/⌘\d/, '').trim(); toast(`Switched to ${$('#ws-name').textContent}`, 'info'); }));
  $('#notif-list').innerHTML = notifications.map((n) => `<div class="flex gap-3 px-4 py-3 hover:bg-muted/50"><i data-lucide="${n.icon}" class="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"></i><div><p>${n.text}</p><p class="mt-0.5 text-xs text-muted-foreground">${n.time}</p></div></div>`).join('');

  // Mobile sidebar
  function closeSidebar() { $('#sidebar').classList.add('-translate-x-full'); $('#side-overlay').classList.add('hidden'); }
  $('#menu-btn').addEventListener('click', () => { $('#sidebar').classList.remove('-translate-x-full'); $('#side-overlay').classList.remove('hidden'); });
  $('#side-overlay').addEventListener('click', closeSidebar);

  // New booking dialog
  $('#cust-list').innerHTML = customers.map((c) => `<option value="${c.name}">`).join('');
  $('#nb-service').innerHTML = services.map((s) => `<option value="${s.id}">${s.name} · ${s.duration} min</option>`).join('');
  const syncProviders = () => { const sid = $('#nb-service').value; $('#nb-provider').innerHTML = team.filter((t) => t.services.includes(sid)).map((t) => `<option value="${t.id}">${t.name}</option>`).join(''); };
  $('#nb-service').addEventListener('change', syncProviders); syncProviders();
  $('#new-booking-form').date.valueAsDate = new Date();
  $('#new-booking-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const s = services.find((x) => x.id === f.service.value);
    const p = team.find((x) => x.id === f.provider.value);
    const start = new Date(`${f.date.value}T${f.time.value}`);
    const end = new Date(start.getTime() + s.duration * 60e3);
    // Same overlap test the server must run inside a locked transaction
    const clash = bookings.find((b) => b.provider.id === p.id && !['cancelled', 'rejected'].includes(b.status) && b.start < end && b.end > start);
    if (clash) return toast(`${p.name} is already booked at ${fTime(clash.start)}. Pick another time.`, 'error');
    let c = customers.find((x) => x.name === f.customer.value);
    if (!c) { c = { id: 'c' + Date.now(), name: f.customer.value, email: '—', phone: '—', visits: 0, spent: 0, source: 'Manual', tags: ['New'], since: new Date() }; customers.push(c); }
    bookings.push({ id: 'BK-' + (24100 + bookings.length), service: s, provider: p, customer: c, start, end, status: f.status.value, paid: s.price ? 'unpaid' : 'free', amount: s.price, notes: f.note.value, answers: { Source: 'Manual booking' } });
    bookings.sort((a, b) => a.start - b.start);
    closeLayers(); f.reset(); f.date.valueAsDate = new Date(); syncProviders();
    toast(`Booking created for ${c.name}`);
    route(true);
  });

  // Service dialog
  const COLORS = ['#7c4dff', '#14b8a6', '#22c55e', '#f59e0b', '#f43f5e', '#84cc16', '#3b82f6'];
  let pickColor = COLORS[0];
  $('#color-pick').innerHTML = COLORS.map((c, i) => `<button type="button" data-col="${c}" class="h-7 w-7 rounded-full ring-offset-2 ring-offset-background ${i ? '' : 'ring-2 ring-ring'}" style="background:${c}" aria-label="${c}"></button>`).join('');
  $('#color-pick').addEventListener('click', (e) => { const b = e.target.closest('[data-col]'); if (!b) return; pickColor = b.dataset.col; $$('#color-pick button').forEach((x) => { x.classList.toggle('ring-2', x === b); x.classList.toggle('ring-ring', x === b); }); });
  $('#service-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const data = { name: f.name.value, duration: +f.duration.value, price: +f.price.value, type: f.type.value, location: f.location.value, color: pickColor };
    if (f.dataset.edit) { Object.assign(services.find((s) => s.id === f.dataset.edit), data); toast('Service updated'); }
    else { services.push({ id: 's' + Date.now(), icon: 'star', bookings: 0, active: true, capacity: data.type === 'group' ? 10 : undefined, ...data }); toast(`"${data.name}" created`); }
    closeLayers(); if (current === 'services') route(true);
  });

  // Command palette
  function openCmd() { openLayer('cmd-modal'); $('#cmd-input').value = ''; drawCmd(''); setTimeout(() => $('#cmd-input').focus(), 50); }
  function drawCmd(q) {
    q = q.toLowerCase();
    const groups = [
      ['Pages', Object.entries(TITLES).filter(([, [, l]]) => l.toLowerCase().includes(q)).map(([id, [, l]]) => ({ icon: NAV.flatMap((g) => g[1]).find((x) => x[0] === id)[2], label: l, go: () => (location.hash = id) }))],
      ['Customers', q ? customers.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4).map((c) => ({ icon: 'user', label: c.name, go: () => openCustomer(c.id) })) : []],
      ['Bookings', q ? bookings.filter((b) => `${b.id} ${b.service.name}`.toLowerCase().includes(q)).slice(0, 4).map((b) => ({ icon: 'calendar-check', label: `${b.id} · ${b.service.name}`, sub: fDate(b.start), go: () => openBooking(b.id) })) : []],
    ].filter(([, items]) => items.length);
    const all = groups.flatMap(([, items]) => items);
    let i = 0;
    $('#cmd-results').innerHTML = all.length ? groups.map(([g, items]) => `<p class="px-2 py-1.5 text-xs font-medium text-muted-foreground">${g}</p>${items.map((r) => `<button data-i="${i++}" class="menu-item cmd-item">${r.icon ? `<i data-lucide="${r.icon}"></i>` : ''}<span class="flex-1">${r.label}</span>${r.sub ? `<span class="text-xs text-muted-foreground">${r.sub}</span>` : ''}</button>`).join('')}`).join('') : '<p class="py-6 text-center text-sm text-muted-foreground">No results found.</p>';
    $$('.cmd-item').forEach((el) => el.addEventListener('click', () => { closeLayers(); all[+el.dataset.i].go(); }));
    lucide.createIcons();
  }
  $('#cmd-input').addEventListener('input', (e) => drawCmd(e.target.value));
  $('#cmd-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('.cmd-item')?.click(); });
  $('#search-btn').addEventListener('click', openCmd);
  $('#search-btn-m').addEventListener('click', openCmd);
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); } });

  route();
})();
