(() => {
  const A = k => `<svg class="ic" viewBox="0 0 24 24"><path d="${k}"/></svg>`, arrow = A('M5 12h14M13 6l6 6-6 6');
  const BELL_PATH = 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4';
  const SETTINGS_PATH = 'M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z';
  const GLOBE_PATH = 'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z';
  const SUN_PATH = '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>';
  const MOON_PATH = '<path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"/>';
  const sky = `<svg class="sky" viewBox="0 0 800 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path fill="#1c1a2a" d="M0 130h60V90h30v40h40V70h36v60h30V95h50v35h30V55h34v75h40V85h44v45h36V40h28v90h50V75h40v55h36V60h44v70h52V95h60v40H0z"/><path fill="none" stroke="#ffc21a" stroke-width="3" d="M330 260C200 180 260 140 560 130M800 215C520 185 450 150 560 130"/><path fill="none" stroke="#ffc21a" stroke-opacity=".2" stroke-width="14" d="M330 260C200 180 260 140 560 130"/><use href="#car" x="520" y="95" width="240" height="120"/></svg>`;

  // Single persistent language <select> created by index.html MutationObserver translator
  const langSelect = document.querySelector('#app > select[aria-label="Language"]');
  const LANG_NAMES = { en: 'English', ta: 'தமிழ்', ml: 'മലയാളം', hi: 'हिन्दी', kn: 'ಕನ್ನಡ' };

  // Theme state: Light Theme is strictly the default for first-time users
  let currentMode = 'light';
  try { currentMode = localStorage.getItem('mode') === 'dark' ? 'dark' : 'light'; } catch { }
  function applyMode(m) {
    currentMode = m === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.mode = currentMode;
    try { localStorage.setItem('mode', currentMode); } catch { }
    document.querySelectorAll('.theme-opt').forEach(btn => {
      const active = btn.dataset.theme === currentMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }
  applyMode(currentMode);

  // Mount the single top-right Notification bell ONLY after the splash screen (#sp) has finished
  function mountTopBell() {
    if (document.getElementById('top-bell')) return;
    const app = $('app');
    if (!app) return;
    const bellBtn = document.createElement('button');
    bellBtn.id = 'top-bell';
    bellBtn.type = 'button';
    bellBtn.setAttribute('aria-label', 'Notifications');
    bellBtn.setAttribute('title', 'Notifications');
    bellBtn.innerHTML = A(BELL_PATH);
    bellBtn.onclick = () => bell();
    app.appendChild(bellBtn);
  }
  (function waitForAppReady() {
    const sp = document.getElementById('sp');
    if (!sp) { mountTopBell(); return; }
    const isGone = () => {
      const cs = getComputedStyle(sp);
      return cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0;
    };
    if (isGone()) { mountTopBell(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.body.classList.add('app-ready');
      mountTopBell();
    };
    sp.addEventListener('animationend', e => {
      if (e.target === sp && e.animationName === 'bye') finish();
    });
    // Fallback for reduced motion / interrupted animations: only after fade completes
    const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(finish, reduced ? 100 : 3100);
  })();

  // Keep language <select> safe in #app before <main> is replaced
  function parkLangSelect() {
    const app = $('app');
    if (langSelect && langSelect.parentNode !== app) app.prepend(langSelect);
  }

  // Build clean sidebar with strictly: Home, Post ride, Activity, Account, Settings
  function paintNav() {
    const n = $('n');
    if (!n) return;
    const items = [
      ['home', 'Home', ic('home')],
      ['post', 'Post ride', ic('post')],
      ['trips', 'Activity', ic('trips')],
      ['me', 'Account', ic('me')],
      ['settings', 'Settings', A(SETTINGS_PATH)]
    ];
    n.innerHTML = items.map(([id, label, svg]) =>
      `<button type="button" class="${tab === id ? 'on' : ''}" data-nav="${id}">${svg}<span>${label}</span></button>`
    ).join('');
    n.querySelectorAll('[data-nav]').forEach(btn => {
      btn.onclick = () => go(btn.dataset.nav);
    });
  }

  // Render guest Account page with Login option inside Account
  function renderGuestAccount() {
    const m = $('m');
    if (!m) return;
    m.innerHTML = `<div class="account-guest-wrap">
    <h1>Account</h1>
    <p class="settings-sub">Manage your profile, rides, and preferences.</p>
    <div class="account-guest-card">
      <div class="account-guest-av">${ic('me')}</div>
      <h2>Sign in to Share Ride</h2>
      <p>Log in to view your profile, verify documents, track your trips, and Post rides.</p>
      <button type="button" class="main" id="account-login-btn">Log in</button>
    </div>
  </div>`;
    const btn = document.getElementById('account-login-btn');
    if (btn) btn.onclick = () => login();
  }

  // Render dedicated Settings page with Language Settings + Theme Settings
  function renderSettings() {
    const m = $('m');
    if (!m) return;
    const curLang = (langSelect && langSelect.value) || 'en';
    m.innerHTML = `<div class="settings-page">
    <h1>Settings</h1>
    <p class="settings-sub">Personalise your language and appearance preferences.</p>

    <section class="settings-card" aria-labelledby="lang-heading">
      <div class="settings-card-head">
        <div class="settings-icon">${A(GLOBE_PATH)}</div>
        <div>
          <h2 id="lang-heading">Language</h2>
          <small>Choose your preferred application language</small>
        </div>
      </div>
      <div class="settings-lang-slot" id="settings-lang-slot"></div>
      <div class="settings-lang-current">
        <span>Current language</span>
        <b id="settings-lang-label">${LANG_NAMES[curLang] || 'English'}</b>
      </div>
    </section>

    <section class="settings-card" aria-labelledby="theme-heading">
      <div class="settings-card-head">
        <div class="settings-icon"><svg class="ic" viewBox="0 0 24 24">${currentMode === 'dark' ? MOON_PATH : SUN_PATH}</svg></div>
        <div>
          <h2 id="theme-heading">Theme</h2>
          <small>Light Theme is the default. Your choice is saved on this device.</small>
        </div>
      </div>
      <div class="theme-options" role="group" aria-label="Theme selection">
        <button type="button" class="theme-opt${currentMode === 'light' ? ' active' : ''}" data-theme="light" aria-pressed="${currentMode === 'light'}">
          <svg viewBox="0 0 24 24">${SUN_PATH}</svg>
          <span class="theme-opt-text"><b>Light Theme</b><small>Clean off-white default</small></span>
          <span class="theme-badge">Active</span>
        </button>
        <button type="button" class="theme-opt${currentMode === 'dark' ? ' active' : ''}" data-theme="dark" aria-pressed="${currentMode === 'dark'}">
          <svg viewBox="0 0 24 24">${MOON_PATH}</svg>
          <span class="theme-opt-text"><b>Dark Theme</b><small>Calm deep charcoal</small></span>
          <span class="theme-badge">Active</span>
        </button>
      </div>
    </section>
  </div>`;

    const slot = document.getElementById('settings-lang-slot');
    if (langSelect && slot) {
      slot.appendChild(langSelect);
      const label = document.getElementById('settings-lang-label');
      const syncLabel = () => { if (label) label.textContent = LANG_NAMES[langSelect.value] || langSelect.value; };
      langSelect.addEventListener('change', syncLabel);
      syncLabel();
    }
    m.querySelectorAll('.theme-opt').forEach(btn => {
      btn.onclick = () => {
        applyMode(btn.dataset.theme);
        const iconBox = m.querySelector('#theme-heading')?.closest('.settings-card-head')?.querySelector('.settings-icon');
        if (iconBox) iconBox.innerHTML = `<svg class="ic" viewBox="0 0 24 24">${currentMode === 'dark' ? MOON_PATH : SUN_PATH}</svg>`;
      };
    });
  }

  function paint() {
    paintNav();
    if (tab === 'settings') {
      renderSettings();
      return;
    }
    if (tab === 'me' && !me) {
      renderGuestAccount();
      return;
    }
    if (tab !== 'home') return;
    const m = $('m'), old = [...m.children], end = old.findIndex(e => e.classList.contains('bento'));
    if (m.querySelector('.hero') || end < 0) return;
    const extra = old.slice(end + 1);
    const recent = [['Coimbatore', 'Gandhipuram, Tamil Nadu'], ['Madurai', 'Mattuthavani, Tamil Nadu']].map(a => `<button class="row" onclick="list('${a[0]}')">${ic('clock')}<div><b>${a[0]}</b><small>${a[1]}</small></div>›</button>`).join('');
    const card = (x, a, b, c, t, d) => `<button class="big" onclick="where()">${scene(x, a, b, c)}<span><b>${t}</b><small>${d}</small></span><i>${arrow}</i></button>`;
    const chip = (t, p, on) => `<button class="chip${on ? ' on' : ''}" onclick="where()">${A(p)}${t}</button>`;
    m.innerHTML = `<header class="hero">${sky}<h1>Share <em>Ride</em></h1><p>Travel smarter. Together.</p></header>${tabs()}
<div class="search">${ic('find')}<b><button onclick="where()">Where to?</button></b><button class="round" aria-label="Search" onclick="where()">${arrow}</button></div>${recent}
<div class="head"><h2>Travel your way</h2><button onclick="where()">View all →</button></div><div class="car">${card('car', '#ff9a5a', '#6b3fa0', 1, 'Outstation rides', 'Share the trip to your home town')}${card('bike', '#38b6c9', '#23396e', 2, 'College rides', 'Bike pool, preview only')}${card('car', '#8f7cff', '#f2a7d8', 3, 'Pongal home trips', 'Travel together this festival')}</div>
<div class="head"><h2>Explore</h2></div><div class="chips">${chip('Daily', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', 1)}${chip('Long trips', 'M8 4L5 20M16 4l3 16M12 5v3M12 11v3M12 17v3')}${chip('Preview', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 10a2 2 0 100 4 2 2 0 000-4z')}${chip('Filter', 'M4 8h16M4 16h16M9 6v4M15 14v4')}</div>`;
    extra.forEach(e => m.appendChild(e));
  }

  let pending = null, saved = [];
  const need = f => { pending = f; login(); };
  const l0 = login;
  login = s => {
    l0(s);
    $('sb').insertAdjacentHTML('beforeend', '<button class="main later" data-later>Not now, keep browsing</button>');
    $('sb').querySelector('[data-later]').onclick = () => { pending = null; shut(); };
  };
  const e0 = enter;
  enter = () => { const f = pending; pending = null; e0(); paint(); if (f) f(); };
  const b0 = book;
  book = id => me ? b0(id) : need(() => b0(id));
  $('sh').onclick = e => { if (e.target == $('sh')) shut(); };

  function guest() {
    document.body.classList.toggle('guest', !me);
  }

  const VALID_TABS = ['home', 'post', 'trips', 'me', 'settings'];
  const g = go;
  go = async t => {
    const next = t || tab;
    if (!me && next === 'trips') return need(() => go(next));
    parkLangSelect();
    tab = next;
    try { if (VALID_TABS.includes(next)) history.replaceState(null, '', '#' + next); } catch { }
    if (next === 'settings') {
      shut();
      paintNav();
      renderSettings();
      guest();
      return;
    }
    await g(next);
    paint();
    guest();
    if (!me && tab === 'post') {
      const b = $('m').querySelector('.main');
      if (b) {
        b.onclick = () => need(async () => {
          const vals = saved;
          await go('post');
          $('m').querySelectorAll('input,select').forEach((el, i) => el.value = vals[i]);
        });
        const h = b.onclick;
        b.onclick = () => { saved = [...$('m').querySelectorAll('input,select')].map(el => el.value); h(); };
      }
    }
  };

  // Restore valid hash tab on refresh
  const initialHash = location.hash.replace('#', '');
  if (VALID_TABS.includes(initialHash) && (initialHash !== 'trips' || me)) {
    tab = initialHash;
  }
  paint();
  guest();
  if (tab === 'settings') renderSettings();
  else if (tab === 'me' && !me) renderGuestAccount();

  api('/api/me').then(u => {
    if (u) {
      me = u;
      paint();
      guest();
    }
  }).catch(() => { });
})();

(() => {
  let clientId, script;
  const load = () => script ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { script = null; s.remove(); no() }; document.head.appendChild(s) });
  const signedIn = async r => { try { me = await api('/api/google', { credential: r.credential }); logged = true; enter(); login = () => { } } catch (e) { const er = $('er'); if (er) er.textContent = e.message || 'Google sign-in is unavailable right now.' } };
  const hideGoogle = box => {
    if (!box) return;
    const prev = box.previousElementSibling;
    if (prev && prev.classList.contains('or')) prev.remove();
    box.remove();
  };
  const l1 = login; login = async s => {
    l1(s);
    const later = $('sb').querySelector('[data-later]'); if (!later) return;
    later.insertAdjacentHTML('beforebegin', '<div class="or">or</div><div id="gbtn"></div>');
    const box = $('gbtn');
    try {
      const cfg = await api('/api/config');
      clientId = cfg && cfg.googleClientId ? String(cfg.googleClientId).trim() : '';
      if (!clientId) { hideGoogle(box); return }
      await load();
      if (!box.isConnected) return;
      if (!window.google || !google.accounts || !google.accounts.id) { hideGoogle(box); return }
      google.accounts.id.initialize({ client_id: clientId, callback: signedIn });
      google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(box.clientWidth || 300, 400) });
    } catch {
      hideGoogle(box);
    }
  };
})();

// Car video on the home banner and the login box
(() => {
  const clip = c => `<video class="${c}" src="car.mp4" autoplay muted loop playsinline aria-hidden="true"></video>`;
  const play = v => { if (v) { v.muted = true; v.play().catch(() => { }) } };
  function banner() { const s = $('m').querySelector('.hero .sky'); if (!s) return; s.outerHTML = clip('herocar'); play($('m').querySelector('.herocar')) }
  const g2 = go; go = async t => { await g2(t); banner() };
  const l2 = login; login = s => { l2(s); const r = $('sb').querySelector('.road'); if (!r) return; r.outerHTML = clip('logincar'); play($('sb').querySelector('.logincar')) };
  banner();
})();

/* New "Where to?" screen */
(() => {
  where = () => {
    sheet(`<div class="wt">
      <button class="pill" onclick="shut()">Back</button>
      <h1>Where to?</h1>
      <input id="f" placeholder="Pickup location">
      <div id="stops"></div>
      <input id="t" placeholder="Drop location">
      <button class="addstop" type="button">+ Add stop</button>
      <input type="date" aria-label="Date">
      <button class="main find">Find rides</button>
    </div>`);
    const box = document.getElementById('sb');
    box.querySelector('.addstop').onclick = () => {
      const stops = document.getElementById('stops');
      if (stops.children.length >= 3) return;
      stops.insertAdjacentHTML('beforeend', '<div class="stop"><input placeholder="Stop"><button type="button" aria-label="Remove stop">&times;</button></div>');
      const row = stops.lastElementChild;
      row.querySelector('button').onclick = () => row.remove();
    };
    box.querySelector('.find').onclick = () => {
      const from = document.getElementById('f'), to = document.getElementById('t');
      if (!from.value.trim()) return from.focus();
      if (!to.value.trim()) return to.focus();
      list(to.value.trim());
    };
  };
})();

/* Global persistent Car & Bike background slideshow across EVERY page */
(() => {
  const SLIDES = [
    { src: 'bg-car-1.jpg', label: 'Modern sedan on a quiet coastal highway' },
    { src: 'bg-bike-2.jpg', label: 'Modern classic motorcycle on an open road at dusk' },
    { src: 'bg-car-2.jpg', label: 'Electric SUV on a tree-lined road' },
    { src: 'bg-bike-2.jpg', label: 'Modern classic motorcycle on an open road at dusk' }
  ];
  const INTERVAL_MS = 10000;
  let slideIdx = 0;
  let activeLayer = 0;
  let timer = null;
  const preloaded = new Map();

  function preload(src) {
    if (preloaded.has(src)) return preloaded.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    preloaded.set(src, p);
    return p;
  }

  function ensureWrap() {
    let wrap = document.getElementById('global-bg-wrap');
    if (wrap) return wrap;
    const app = document.getElementById('app');
    if (!app) return null;
    wrap = document.createElement('div');
    wrap.id = 'global-bg-wrap';
    wrap.className = 'global-bg-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<div class="global-bg-layer"></div><div class="global-bg-layer"></div><div class="global-bg-overlay"></div>';
    app.prepend(wrap);
    return wrap;
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  async function advance() {
    if (document.hidden) return;
    const wrap = ensureWrap();
    if (!wrap) return;
    const layers = wrap.querySelectorAll('.global-bg-layer');
    if (layers.length < 2) return;
    const nextIdx = (slideIdx + 1) % SLIDES.length;
    const nextSrc = SLIDES[nextIdx].src;
    const loaded = await preload(nextSrc);
    if (!loaded || document.hidden || !wrap.isConnected) return;

    const nextLayerIdx = activeLayer === 0 ? 1 : 0;
    const curEl = layers[activeLayer];
    const nextEl = layers[nextLayerIdx];

    nextEl.style.backgroundImage = `url("${nextSrc}")`;
    nextEl.classList.remove('is-active');
    void nextEl.offsetWidth;
    nextEl.classList.add('is-active');
    curEl.classList.remove('is-active');

    activeLayer = nextLayerIdx;
    slideIdx = nextIdx;
    preload(SLIDES[(slideIdx + 1) % SLIDES.length].src);
  }

  function start() {
    stop();
    const wrap = ensureWrap();
    if (!wrap) return;
    const layers = wrap.querySelectorAll('.global-bg-layer');
    if (layers.length < 2) return;
    if (!layers[activeLayer].style.backgroundImage) {
      layers[activeLayer].style.backgroundImage = `url("${SLIDES[slideIdx].src}")`;
      layers[activeLayer].classList.add('is-active');
    }
    preload(SLIDES[(slideIdx + 1) % SLIDES.length].src);
    timer = setInterval(advance, INTERVAL_MS);
  }

  const onVisChange = () => {
    if (document.hidden) stop();
    else start();
  };
  const onUnload = () => {
    stop();
    document.removeEventListener('visibilitychange', onVisChange);
  };

  document.addEventListener('visibilitychange', onVisChange);
  window.addEventListener('beforeunload', onUnload, { once: true });
  start();
})();
