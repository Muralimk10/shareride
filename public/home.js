/* Personalized, left-aligned Zen Routes Home screen */
(() => {
  const I = {
    search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
    clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
    pin: 'M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4z',
    route: 'M5 20L9 4M19 20L15 4M12 6v3M12 12v3M12 18v2',
    women: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
    tourist: 'M3 19l6-10 4 6 3-4 5 8H3zM17 5a2 2 0 100 4 2 2 0 000-4z',
    temple: 'M4 21h16M6 21v-6h12v6M8 15v-4h8v4M10 11V7l2-3 2 3v4M9 7h6',
    airport: 'M12 3l2 6 7 4v2l-7-2v4l2 2v1l-4-1-4 1v-1l2-2v-4l-7 2v-2l7-4 2-6z',
    arrow: 'M9 6l6 6-6 6'
  };
  const TILES = [
    { id: 'women-only', title: 'Women Only', sub: 'For riders with a Female profile.', icon: 'women' },
    { id: 'tourist-trips', title: 'Tourist Trips', sub: 'Explore destinations and share your journey.', icon: 'tourist' },
    { id: 'temple-trips', title: 'Temple Trips', sub: 'Travel together on spiritual journeys.', icon: 'temple' },
    { id: 'airport-stations', title: 'Airport & Stations', sub: 'Convenient airport and railway station rides.', icon: 'airport' }
  ];
  const POPULAR = [
    { from: 'Chennai', to: 'Coimbatore', t: 'Chennai to Coimbatore', s: 'Popular route' },
    { from: 'Chennai', to: 'Trichy', t: 'Chennai to Trichy', s: 'Popular route' },
    { from: 'Madurai', to: 'Chennai', t: 'Madurai to Chennai', s: 'Popular route' }
  ];
  const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const first = u => (u && u.name ? String(u.name).trim().split(/\s+/)[0] : '');
  const userKey = u => (u && (u.id || u.phone || u.email) ? 'recent_user_' + String(u.id || u.phone || u.email) : '');

  function readUserRecent(u) {
    const key = userKey(u);
    if (!key) return [];
    try {
      const arr = JSON.parse(localStorage.getItem(key));
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function saveUserRecent(u, from, to) {
    const key = userKey(u);
    if (!key || !to) return;
    const f = String(from || '').trim();
    const t = String(to).trim();
    const label = f ? `${f} to ${t}` : t;
    const sub = f ? `${f} → ${t}` : 'Recent search';
    const existing = readUserRecent(u).filter(r =>
      String(r.t || '').toLowerCase() !== label.toLowerCase() &&
      !(r.to && String(r.to).toLowerCase() === t.toLowerCase() && String(r.from || '').toLowerCase() === f.toLowerCase())
    );
    existing.unshift({ t: label, s: sub, from: f, to: t, ts: Date.now() });
    try { localStorage.setItem(key, JSON.stringify(existing.slice(0, 12))); } catch {}
  }

  function greet(u) {
    const n = first(u);
    const h = document.querySelector('.uhome .ug');
    const p = document.querySelector('.uhome .ugs');
    if (!h || !p) return;
    h.textContent = n ? `Hi, ${n}!` : 'Share Ride';
    p.textContent = 'Travel smarter. Together.';
  }

  function openWith(from, to) {
    if (typeof me !== 'undefined' && me && to) saveUserRecent(me, from, to);
    window.selectedTripCategory = null;
    where();
    const f = document.getElementById('f'), t = document.getElementById('t');
    if (f && from) f.value = from;
    if (t && to) { t.value = to; t.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  function modeControl() {
    return `<div class="pool-seg" role="tablist" aria-label="Choose pooling mode">
      <button type="button" role="tab" aria-selected="${k === 'car'}" class="pool-opt${k === 'car' ? ' on' : ''}" data-pool="car">
        <svg viewBox="0 0 120 60" aria-hidden="true"><use href="#car"/></svg>
        <span>Car Pool</span>
      </button>
      <button type="button" role="tab" aria-selected="${k === 'bike'}" class="pool-opt${k === 'bike' ? ' on' : ''}" data-pool="bike">
        <svg viewBox="0 0 120 60" aria-hidden="true"><use href="#bike"/></svg>
        <span>Bike Pool</span>
      </button>
    </div>`;
  }

  function dedupeRecent(items) {
    const seen = new Set();
    return items.filter(r => {
      const key = `${String(r.from || '').toLowerCase()}|${String(r.to || r.t || '').toLowerCase()}`;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function renderRecentSection(u, showAll) {
    const slot = document.getElementById('home-recent-slot');
    if (!slot) return;
    if (!u) { slot.innerHTML = ''; return; }
    const local = readUserRecent(u);
    const items = dedupeRecent(local);
    if (!items.length) { slot.innerHTML = ''; return; }
    const visible = showAll ? items : items.slice(0, 4);
    slot.innerHTML = `<div class="home-sec-head">
        <h2 class="uh2">Recent Rides</h2>
        ${items.length > 4 ? `<button type="button" class="home-view-all" id="recent-view-all">${showAll ? 'Show less' : 'View All'}</button>` : ''}
      </div>
      <div class="ul">${visible.map((r, i) => `
        <button type="button" data-ri="${i}">
          <i>${S(I.clock)}</i>
          <div><b>${esc(r.t)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</div>
          ${S(I.arrow)}
        </button>`).join('')}
      </div>`;
    slot.querySelectorAll('[data-ri]').forEach(btn => {
      const r = visible[+btn.dataset.ri];
      btn.onclick = () => openWith(r.from || '', r.to || r.t || '');
    });
    const va = document.getElementById('recent-view-all');
    if (va) va.onclick = () => renderRecentSection(u, !showAll);
  }

  async function hydrateUserRecent(u) {
    if (!u) return;
    renderRecentSection(u, false);
    try {
      const bookings = await api('/api/bookings');
      if (!Array.isArray(bookings) || !bookings.length) return;
      if (typeof tab !== 'undefined' && tab !== 'home') return;
      bookings.slice(0, 8).forEach(b => {
        const from = b.from_place || b.from || '';
        const to = b.to_place || b.to || '';
        if (to) saveUserRecent(u, from, to);
      });
      renderRecentSection(u, false);
    } catch {
      // Backend unavailable: keep only actual local history for this user (no fake data)
    }
  }

  // Record searches performed by logged-in users into their own history
  const baseList = list;
  list = async dest => {
    const f = document.getElementById('f')?.value.trim() || '';
    const d = String(dest || '').trim();
    if (typeof me !== 'undefined' && me && d) saveUserRecent(me, f, d);
    return baseList(dest);
  };

  function bindModeButtons(m) {
    m.querySelectorAll('.pool-opt').forEach(btn => {
      btn.onclick = () => {
        k = btn.dataset.pool;
        m.querySelectorAll('.pool-opt').forEach(b => {
          const active = b.dataset.pool === k;
          b.classList.toggle('on', active);
          b.setAttribute('aria-selected', String(active));
        });
      };
    });
  }

  function render() {
    const m = document.getElementById('m');
    if (!m || tab !== 'home') return;
    window.selectedTripCategory = null;
    if (k !== 'car' && k !== 'bike') k = 'car';

    const tiles = TILES.map((t, i) => `
      <button type="button" class="tcat-card" data-t="${i}" data-cat="${t.id}">
        <span class="tcat-ic" aria-hidden="true">${S(I[t.icon])}</span>
        <span class="tcat-body">
          <b>${esc(t.title)}</b>
          <small>${esc(t.sub)}</small>
        </span>
      </button>`).join('');
    const popularHtml = POPULAR.map((r, i) => `<button type="button" data-pi="${i}"><i>${S(I.route)}</i><div><b>${esc(r.t)}</b><small>${esc(r.s)}</small></div>${S(I.arrow)}</button>`).join('');

    m.innerHTML = `<div class="uhome">
      <div class="uhome-greet">
        <h1 class="ug"></h1>
        <p class="ugs">Travel smarter. Together.</p>
      </div>
      ${modeControl()}
      <button type="button" class="usearch" id="home-search-bar" aria-label="Where do you want to go?">
        ${S(I.search)}
        <b>Where do you want to go?</b>
        <span>${S(I.clock)}Any time</span>
      </button>
      <div id="home-recent-slot"></div>
      <div class="uq">${tiles}</div>
      <h2 class="uh2">Popular routes</h2>
      <div class="ul">${popularHtml}</div>
      <div class="upromo"><div><b>Driving somewhere?</b><small>Offer your empty seats and share the fuel cost.</small></div><button type="button" onclick="go('post')">Post a ride</button></div>
    </div>`;

    bindModeButtons(m);
    const searchBtn = document.getElementById('home-search-bar');
    if (searchBtn) searchBtn.onclick = () => { window.selectedTripCategory = null; where(); };
    m.querySelectorAll('.uq button').forEach(b => {
      b.onclick = () => {
        const cat = TILES[+b.dataset.t];
        if (cat) window.selectedTripCategory = { id: cat.id, title: cat.title };
        where();
      };
    });
    m.querySelectorAll('[data-pi]').forEach(b => {
      const r = POPULAR[+b.dataset.pi];
      b.onclick = () => openWith(r.from, r.to);
    });

    if (typeof me !== 'undefined' && me) {
      greet(me);
      hydrateUserRecent(me);
    } else {
      greet(null);
      api('/api/me').then(u => {
        if (u && tab === 'home') {
          greet(u);
          hydrateUserRecent(u);
        }
      }).catch(() => {});
    }
  }

  const g = go;
  go = async t => { await g(t); render(); };
  render();
})();
