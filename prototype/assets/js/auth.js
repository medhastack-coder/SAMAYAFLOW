// Auth: hash-routed panels, validation, password meter, OTP, workspace onboarding
(function () {
  const { $, $$, toast } = UI;
  const TITLES = { login: 'Log in', register: 'Create account', forgot: 'Reset password', twofa: 'Verify', verify: 'Check your email' };

  function show(name) {
    const target = TITLES[name] ? name : 'login';
    $$('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== target));
    document.title = TITLES[target] + ' — Slotra';
    const link = $('#switch-link');
    link.textContent = target === 'register' ? 'Log in' : 'Sign up';
    link.href = target === 'register' ? '#login' : '#register';
  }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  show(location.hash.slice(1));

  $$('.pw-toggle').forEach((btn) => btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
    btn.innerHTML = `<i data-lucide="${input.type === 'password' ? 'eye' : 'eye-off'}" class="h-4 w-4"></i>`;
    lucide.createIcons();
  }));

  // Browser-side checks for UX only; the server must validate again
  function validate(form) {
    let ok = true;
    $$('input[required]', form).forEach((i) => {
      const bad = !i.checkValidity();
      i.setAttribute('aria-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) toast('Please fill in the highlighted fields', 'error');
    return ok;
  }

  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(e.target)) return;
    location.hash = 'twofa';
    setTimeout(() => $('#otp input').focus(), 50);
  });

  const otp = $$('#otp input');
  otp.forEach((inp, i) => {
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); if (inp.value && otp[i + 1]) otp[i + 1].focus(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !inp.value && otp[i - 1]) otp[i - 1].focus(); });
    inp.addEventListener('paste', (e) => {
      (e.clipboardData.getData('text').match(/\d/g) || []).slice(0, 6).forEach((d, j) => { if (otp[j]) otp[j].value = d; });
      e.preventDefault();
    });
  });
  $('#otp-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (otp.some((i) => !i.value)) return toast('Enter all 6 digits', 'error');
    toast('Signed in successfully');
    setTimeout(() => (location.href = 'dashboard.html'), 600);
  });

  $('#reg-pw').addEventListener('input', (e) => {
    const v = e.target.value;
    const score = [v.length >= 8, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
    const colors = ['bg-destructive', 'bg-warning', 'bg-info', 'bg-success'];
    $$('#pw-meter span').forEach((s, i) => (s.className = 'h-1 rounded-full transition-colors ' + (i < score ? colors[score - 1] : 'bg-muted')));
    $('#pw-label').textContent = v ? `Strength: ${['Weak', 'Fair', 'Good', 'Strong'][Math.max(score - 1, 0)]}` : 'Use 8+ characters with letters, numbers and symbols.';
  });

  $('#reg-form-1').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(e.target)) return;
    e.target.classList.add('hidden');
    $('#reg-form-2').classList.remove('hidden');
    $('#reg-s1').className = 'flex items-center gap-2 text-muted-foreground';
    $('#reg-s1 .step-dot').className = 'step-dot done';
    $('#reg-s1 .step-dot').innerHTML = '<i data-lucide="check" class="h-3.5 w-3.5"></i>';
    $('#reg-s2').className = 'flex items-center gap-2 font-medium';
    $('#reg-s2 .step-dot').classList.add('current');
    lucide.createIcons();
  });

  $('#biz-name').addEventListener('input', (e) => {
    $('#biz-slug').value = e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  });

  const industries = [['stethoscope', 'Health'], ['scissors', 'Beauty'], ['dumbbell', 'Fitness'], ['graduation-cap', 'Education'], ['briefcase', 'Consulting'], ['home', 'Home']];
  $('#industry-pick').innerHTML = industries.map(([icon, name], i) => `<button type="button" class="option ${i === 0 ? 'selected' : ''} flex flex-col items-center gap-1.5 py-3 text-xs font-medium"><i data-lucide="${icon}" class="h-4 w-4"></i>${name}</button>`).join('');
  $$('#industry-pick button').forEach((b) => b.addEventListener('click', () => $$('#industry-pick button').forEach((x) => x.classList.toggle('selected', x === b))));

  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [detected, 'UTC'];
  $('#tz-select').innerHTML = zones.map((z) => `<option ${z === detected ? 'selected' : ''}>${z}</option>`).join('');

  $('#reg-form-2').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(e.target)) return;
    toast('Workspace created');
    location.hash = 'verify';
  });
  $('#forgot-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(e.target)) return;
    toast('If an account exists for that email, a reset link is on its way', 'info');
    location.hash = 'login';
  });

  lucide.createIcons();
})();
