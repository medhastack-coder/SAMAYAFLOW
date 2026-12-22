// Super administrator console: platform metrics, workspaces, plans, system & audit
(function () {
  const { $, toast, cssVar } = UI;

  const names = ['Aura Wellness Studio', 'Glow Beauty Bar', 'Morgan Consulting', 'BrightPath Tutors', 'Smile Dental Studio', 'TalentBridge Recruiting', 'Flow Yoga Collective', 'FixIt Home Services', 'Pawsome Vet Clinic', 'Ledger & Co Accounting', 'Iron Temple Gym', 'Lens & Light Photography'];
  const plans = ['Pro', 'Starter', 'Teams', 'Pro', 'Teams', 'Teams', 'Pro', 'Starter', 'Pro', 'Teams', 'Pro', 'Starter'];
  const workspaces = names.map((n, i) => {
    const slug = n.split(' ')[0].toLowerCase();
    return { name: n, owner: `owner@${slug}.com`, plan: plans[i], members: [4, 1, 3, 6, 9, 8, 5, 2, 7, 12, 4, 1][i], bookings: [1284, 96, 412, 2210, 3120, 1870, 2650, 140, 1980, 760, 3340, 58][i], status: i === 7 ? 'suspended' : i === 11 ? 'trial' : 'active', created: new Date(2025, i, 3 + i) };
  });
  const TABS = [['overview', 'Overview', 'layout-dashboard'], ['workspaces', 'Workspaces', 'building-2'], ['plans', 'Plans', 'gem'], ['system', 'System & audit', 'server']];
  let tab = 'overview', q = '', charts = [];
  const head = (t, d, r = '') => `<div class="card-header flex-row items-start justify-between gap-4 space-y-0"><div class="space-y-1.5"><p class="card-title">${t}</p>${d ? `<p class="card-description">${d}</p>` : ''}</div>${r}</div>`;

  const V = {
    overview: () => `
      <div class="mb-6"><h1 class="text-2xl font-bold tracking-tight">Platform overview</h1><p class="text-sm text-muted-foreground">All workspaces · last 30 days</p></div>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        ${[['Workspaces', 12480, 'building-2', '+4.2%'], ['Users', 48210, 'users', '+6.8%'], ['Bookings', 391204, 'calendar-check', '+11.3%'], ['MRR', 284900, 'dollar-sign', '+9.1%', '$'], ['Churn', 1.8, 'trending-down', '−0.3%', '', '%']].map(([l, v, ic, d, pre = '', suf = '']) => `<div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">${l}</p><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold" data-count="${v}" data-prefix="${pre}" data-suffix="${suf}">0</p><p class="text-xs text-muted-foreground">${d} from last month</p></div></div>`).join('')}
      </div>
      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <div class="card xl:col-span-2">${head('Growth', 'MRR and new workspaces, last 12 months')}<div class="card-content h-72"><canvas id="growth"></canvas></div></div>
        <div class="card">${head('Plan mix')}<div class="card-content"><div class="h-48"><canvas id="mix"></canvas></div><div class="mt-4 space-y-2 text-sm" id="mix-legend"></div></div></div>
      </div>
      <div class="mt-4 grid gap-4 xl:grid-cols-2">
        <div class="card">${head('Support queue', '7 open tickets')}<div class="divide-y border-t text-sm">${[['Outlook calendar sync failing', 'Smile Dental Studio', 'High'], ['Refund not showing on dashboard', 'Glow Beauty Bar', 'Medium'], ['Custom domain SSL pending', 'Ledger & Co', 'Low'], ['Request: Arabic booking page', 'Iron Temple Gym', 'Low']].map(([t, w, p]) => `<div class="flex items-center gap-3 px-6 py-3"><span class="badge ${p === 'High' ? 'badge-destructive' : 'badge-outline'}">${p}</span><div class="flex-1 min-w-0"><p class="font-medium truncate">${t}</p><p class="text-xs text-muted-foreground">${w}</p></div><button class="btn btn-ghost btn-sm" onclick="UI.toast('Ticket assigned to you','info')">Assign</button></div>`).join('')}</div></div>
        <div class="card">${head('Top workspaces', 'By bookings this month')}<div class="card-content space-y-4">${[...workspaces].sort((a, b) => b.bookings - a.bookings).slice(0, 5).map((w) => `<div><div class="flex justify-between text-sm"><span class="font-medium">${w.name}</span><span class="text-muted-foreground tabular-nums">${w.bookings.toLocaleString()}</span></div><div class="progress mt-1.5 !h-1.5"><div style="width:${(w.bookings / 3400) * 100}%"></div></div></div>`).join('')}</div></div>
      </div>`,
    workspaces: () => `
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 class="text-2xl font-bold tracking-tight">Workspaces</h1><p class="text-sm text-muted-foreground">Every business on the platform</p></div>
        <div class="relative w-full sm:w-72"><i data-lucide="search" class="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"></i><input id="ws-q" class="input pl-8" placeholder="Search workspaces or owners…" value="${q}"></div></div>
      <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[820px]"><thead><tr><th>Workspace</th><th>Plan</th><th class="text-right">Members</th><th class="text-right">Bookings</th><th>Created</th><th>Status</th><th class="text-right">Actions</th></tr></thead><tbody id="ws-rows"></tbody></table></div></div>`,
    plans: () => `
      <div class="mb-6"><h1 class="text-2xl font-bold tracking-tight">Plans & entitlements</h1><p class="text-sm text-muted-foreground">Choose which features each plan includes</p></div>
      <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="table min-w-[600px]"><thead><tr><th>Feature</th>${['Starter · $0', 'Pro · $19', 'Teams · $39/seat'].map((p) => `<th class="text-center">${p}</th>`).join('')}</tr></thead><tbody>
        ${[['Services', '3', 'Unlimited', 'Unlimited'], ['Team members', '1', '1', 'Unlimited'], ['Payments & invoices', 0, 1, 1], ['SMS / WhatsApp reminders', 0, 1, 1], ['Packages & subscriptions', 0, 1, 1], ['Round-robin & collective', 0, 0, 1], ['Workflows & webhooks', 0, 0, 1], ['REST API access', 0, 0, 1], ['Custom domain', 0, 1, 1], ['Remove branding', 0, 1, 1], ['SSO', 0, 0, 1]].map(([f, ...v]) => `<tr><td>${f}</td>${v.map((x) => `<td class="text-center">${typeof x === 'string' ? `<span class="font-medium">${x}</span>` : `<input type="checkbox" class="checkbox" ${x ? 'checked' : ''}>`}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div><div class="flex justify-end border-t p-4"><button class="btn btn-sm" onclick="UI.toast('Entitlements saved. They apply at next sign-in.')">Save changes</button></div></div>`,
    system: () => `
      <div class="mb-6"><h1 class="text-2xl font-bold tracking-tight">System & audit</h1><p class="text-sm text-muted-foreground">Service health and security events</p></div>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">${[['API latency (p95)', '142 ms', 'gauge'], ['Queue backlog', '38 jobs', 'list-ordered'], ['Webhook success', '99.82%', 'webhook'], ['Last backup', '2 hours ago', 'database-backup']].map(([l, v, ic]) => `<div class="card"><div class="card-header flex-row items-center justify-between space-y-0 pb-2"><p class="text-sm font-medium">${l}</p><i data-lucide="${ic}" class="h-4 w-4 text-muted-foreground"></i></div><div class="card-content"><p class="text-2xl font-bold">${v}</p></div></div>`).join('')}</div>
      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <div class="card">${head('Services')}<div class="divide-y border-t text-sm">${[['Web application', 1], ['REST API', 1], ['Reminder worker (cron)', 1], ['Calendar sync worker', 0], ['Email (SMTP)', 1], ['SMS provider', 1], ['Payment webhooks', 1]].map(([n, ok]) => `<div class="flex items-center justify-between px-6 py-3"><span>${n}</span><span class="status ${ok ? 'status-active' : 'status-pending'}">${ok ? 'Operational' : 'Degraded'}</span></div>`).join('')}</div></div>
        <div class="card xl:col-span-2">${head('Audit log', '', '<button class="btn btn-outline btn-sm" onclick="UI.toast(\'Audit log exported\',\'info\')"><i data-lucide="download"></i>Export</button>')}<div class="divide-y border-t text-sm">${[['shield-alert', '5 failed sign-ins, account locked', 'owner@fixit.com', '192.168.4.21', '4 min ago'], ['user-cog', 'Role changed: Employee → Admin', 'alex@aurawellness.com', '10.0.2.14', '22 min ago'], ['key-round', 'API key created (bookings:write)', 'dev@talentbridge.io', '34.201.8.9', '1 hour ago'], ['download', 'Customer data exported (2,410 rows)', 'priya@smiledental.com', '81.2.69.142', '3 hours ago'], ['ban', 'Workspace suspended: FixIt Home Services', 'superadmin@slotra.app', '10.0.0.1', 'Yesterday'], ['credit-card', 'Plan upgraded: Starter → Pro', 'sofia@flowyoga.com', '62.4.11.80', 'Yesterday']].map(([ic, e, u, ip, t]) => `<div class="flex items-center gap-3 px-6 py-3"><i data-lucide="${ic}" class="h-4 w-4 shrink-0 text-muted-foreground"></i><div class="flex-1 min-w-0"><p class="font-medium">${e}</p><p class="truncate text-xs text-muted-foreground font-mono">${u} · ${ip}</p></div><span class="whitespace-nowrap text-xs text-muted-foreground">${t}</span></div>`).join('')}</div></div>
      </div>`,
  };

  function drawWorkspaces() {
    const list = workspaces.filter((w) => !q || `${w.name} ${w.owner}`.toLowerCase().includes(q));
    $('#ws-rows').innerHTML = list.map((w) => `<tr><td><p class="font-medium">${w.name}</p><p class="text-xs text-muted-foreground">${w.owner}</p></td><td><span class="badge ${w.plan === 'Starter' ? 'badge-outline' : w.plan === 'Pro' ? 'badge-secondary' : ''} font-medium">${w.plan}</span></td><td class="text-right tabular-nums">${w.members}</td><td class="text-right tabular-nums">${w.bookings.toLocaleString()}</td><td class="text-muted-foreground">${w.created.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</td><td><span class="status status-${w.status} capitalize">${w.status}</span></td>
      <td class="text-right whitespace-nowrap"><button class="btn btn-ghost btn-sm" title="Every support session is recorded in the audit log" onclick="UI.toast('Support session started and recorded in the audit log','warn')"><i data-lucide="log-in"></i>Sign in as</button><button data-sus="${w.name}" class="btn btn-ghost btn-sm ${w.status === 'suspended' ? '' : 'text-destructive'}">${w.status === 'suspended' ? 'Reactivate' : 'Suspend'}</button></td></tr>`).join('') || '<tr><td colspan="7" class="py-10 text-center text-muted-foreground">No workspaces found</td></tr>';
    lucide.createIcons();
  }

  function render() {
    charts.forEach((c) => c.destroy()); charts = [];
    const tabsHtml = TABS.map(([id, l, ic]) => `<button data-t="${id}" class="tabs-trigger" data-state="${tab === id ? 'active' : ''}"><i data-lucide="${ic}"></i>${l}</button>`).join('');
    $('#admin-tabs').innerHTML = tabsHtml; $('#admin-tabs-m').innerHTML = tabsHtml;
    $('#admin-view').innerHTML = `<div class="fade-in">${V[tab]()}</div>`;
    if (tab === 'overview') {
      Chart.defaults.font.family = 'Geist, Inter, sans-serif';
      Chart.defaults.color = cssVar('muted-foreground');
      Chart.defaults.borderColor = cssVar('border');
      Chart.defaults.plugins.legend.labels.usePointStyle = true;
      Chart.defaults.plugins.legend.labels.boxWidth = 8;
      charts.push(new Chart($('#growth'), { data: { labels: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'], datasets: [
        { type: 'line', label: 'MRR', data: [148, 159, 171, 180, 192, 204, 219, 231, 246, 258, 271, 285].map((v) => v * 1000), borderColor: cssVar('foreground'), backgroundColor: cssVar('foreground', 0.06), fill: true, tension: 0.35, pointRadius: 0, borderWidth: 2, yAxisID: 'y' },
        { type: 'bar', label: 'New workspaces', data: [610, 580, 720, 690, 810, 860, 900, 940, 1010, 980, 1090, 1150], backgroundColor: cssVar('muted-foreground', 0.25), borderRadius: 4, yAxisID: 'y1' }] },
        options: { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'top', align: 'end' } }, scales: { y: { ticks: { callback: (v) => '$' + v / 1000 + 'k' }, border: { display: false } }, y1: { position: 'right', grid: { display: false }, border: { display: false } }, x: { grid: { display: false } } } } }));
      const mix = [['Starter', 58, cssVar('muted-foreground', 0.35)], ['Pro', 31, cssVar('chart-2')], ['Teams', 11, cssVar('foreground')]];
      charts.push(new Chart($('#mix'), { type: 'doughnut', data: { labels: mix.map((m) => m[0]), datasets: [{ data: mix.map((m) => m[1]), backgroundColor: mix.map((m) => m[2]), borderWidth: 2, borderColor: cssVar('card') }] }, options: { maintainAspectRatio: false, cutout: '70%', plugins: { legend: { display: false } } } }));
      $('#mix-legend').innerHTML = mix.map(([p, v, c]) => `<div class="flex items-center gap-2"><span class="h-2 w-2 rounded-full" style="background:${c}"></span><span class="text-muted-foreground">${p}</span><span class="ml-auto font-medium">${v}%</span></div>`).join('');
    }
    if (tab === 'workspaces') { drawWorkspaces(); $('#ws-q').addEventListener('input', (e) => { q = e.target.value.toLowerCase(); drawWorkspaces(); }); }
    lucide.createIcons(); UI.initCounters($('#admin-view'));
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(); }
    const s = e.target.closest('[data-sus]');
    if (s) {
      const w = workspaces.find((x) => x.name === s.dataset.sus);
      if (w.status === 'suspended') { w.status = 'active'; toast(`${w.name} reactivated`); }
      else if (confirm(`Suspend ${w.name}? Its members will lose access.`)) { w.status = 'suspended'; toast(`${w.name} suspended`, 'warn'); }
      drawWorkspaces();
    }
  });
  document.addEventListener('themechange', render);
  render();
})();
