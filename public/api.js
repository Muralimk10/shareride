// Connects the premium screens to your login and database
const esc = s => String(s).replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
const api = async (url, body) => {
  let r;
  try {
    r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  } catch {
    const err = new Error('Unable to connect to the server. Please try again when the backend is running.');
    err.code = 'BACKEND_UNAVAILABLE';
    throw err;
  }
  const ct = (r.headers.get('content-type') || '').toLowerCase();
  const isJson = ct.includes('application/json');
  let j = null;
  if (isJson) {
    try { j = await r.json(); } catch { j = null; }
  }
  if (!r.ok) {
    if (j && j.error) throw new Error(j.error);
    const err = new Error(
      r.status === 404 || !isJson
        ? 'Backend server is not connected yet. Authentication and live data require the backend API.'
        : 'Something went wrong. Please try again.'
    );
    err.code = r.status === 404 || !isJson ? 'BACKEND_UNAVAILABLE' : 'API_ERROR';
    err.status = r.status;
    throw err;
  }
  if (!isJson) {
    const err = new Error('Backend server is not connected yet. Received an unexpected response.');
    err.code = 'BACKEND_UNAVAILABLE';
    throw err;
  }
  return j;
};
let me = null, from = 'Chennai';

login = (signup = false) => {
  full(`<div class="road">${v('car')}</div><h1 style="font-size:32px;margin-top:18px">Share the road.<br>Split the cost.</h1>
  ${signup ? '<input id="nm" placeholder="Name" autocomplete="name">' : ''}<input id="ph" type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit phone" autocomplete="tel">
  <input id="pw" type="password" placeholder="Password (8+ characters)" autocomplete="${signup ? 'new-password' : 'current-password'}">
  ${signup ? '<label class="auth-check"><input type="checkbox" id="a" style="width:auto"> I am 18 or older</label>' : ''}
  <button type="button" class="main" onclick="auth(${signup})">${signup ? 'Create account' : 'Log in'}</button>
  <button type="button" class="auth-link" onclick="login(${!signup})">${signup ? 'I already have an account' : 'Create a new account'}</button>`);
};
async function auth(signup) {
  const er = $('er');
  const name = signup ? ($('nm')?.value || '').trim() : '';
  const phone = ($('ph')?.value || '').trim();
  const password = $('pw')?.value || '';
  if (er) er.textContent = '';
  if (signup && !name) { if (er) er.textContent = 'Please enter your name.'; return; }
  if (!/^\d{10}$/.test(phone)) { if (er) er.textContent = 'Please enter a valid 10-digit phone number.'; return; }
  if (password.length < 8) { if (er) er.textContent = 'Password must be at least 8 characters.'; return; }
  if (signup && !$('a')?.checked) { if (er) er.textContent = 'Confirm that you are 18 or older.'; return; }
  try {
    me = await api('/api/' + (signup ? 'signup' : 'login'), { name, phone, password });
    enter();
  } catch (e) {
    if (er) er.textContent = e.message || 'Unable to sign in right now.';
  }
}
api('/api/me')
  .then(u => { if (u) { me = u; login = () => {}; logged = true; shut(); } })
  .catch(() => {});


list = async d => {
  from = $('f')?.value || 'Chennai';
  const dest = d || 'Coimbatore';
  to = esc(dest);
  try {
    const rides = await api('/api/rides?' + new URLSearchParams({ type: k, from, to: dest }));
    data[k] = rides.map(r => [esc(r.name), '', r.time, r.price, r.seats + ' seat(s)', r.id]);
    shut();
    $('m').innerHTML = `<button class="pill" onclick="go('home')">‹ Back</button><h1 style="margin-top:14px">${esc(from)} to ${to}</h1>` +
      (data[k].map((r, i) => `<button class="ride" onclick="pick(${i})">${v(k)}<div><b>${r[2]}</b><small>${r[0]}</small><small>${r[4]}</small></div><span class="price">₹${r[3]}</span></button>`).join('') || '<small>No rides found.</small>');
  } catch (e) { msg('Sorry', esc(e.message)); }
};
pick = i => {
  const r = data[k][i];
  sheet(`<h2 style="margin-top:0">${r[0]}</h2>${map()}<div class="row"><div><b>${esc(from)} to ${to}</b><small>${r[2]}, ${r[4]}</small></div><b>₹${r[3]}</b></div>` + btn('Request seat', `book(${r[5]})`));
};
book = async id => {
  try { await api('/api/bookings', { rideId: id }); msg('Request sent', 'Check Activity for approval.'); }
  catch (e) { msg('Not booked', esc(e.message)); }
};

getMine = async () => (await api('/api/myrides')).map(r => ({ ...r, from: esc(r.from), to: esc(r.to) }));
savePrice = (id, price) => api(`/api/rides/${id}/price`, { price });

const act = async (id, a) => {
  try { await api(`/api/bookings/${id}/${a}`, {}); go('trips'); }
  catch (e) { msg('Sorry', esc(e.message)); }
};
trip = i => {
  const x = trips[i];
  sheet(`<h2 style="margin-top:0">${esc(x.from_place)} to ${esc(x.to_place)}</h2><small>${x.time} | ₹${x.price} | ${x.status}</small>` +
    (x.mine && x.status === 'waiting' ? btn('Accept request', `act(${x.id},'accept')`) : '') +
    (x.status !== 'cancelled' ? btn('Cancel booking', `act(${x.id},'cancel')`) : '') + btn('Close', 'shut()'));
};

const baseGo = go;
go = async t => {
  baseGo(t);
  if (tab === 'post') $('m').querySelector('.main').onclick = async () => {
    const [f, dest, time, seats, price] = [...$('m').querySelectorAll('input,select')].map(e => e.value);
    try {
      await api('/api/rides', { type: k, from: f, to: dest, time, seats: parseInt(seats), price });
      msg('Ride posted', 'Riders can now find it.');
    } catch (e) { msg('Not posted', esc(e.message)); }
  };
  if (tab === 'trips') {
    const all = await api('/api/bookings').catch(() => []);
    if (tab !== 'trips') return;
    trips = all;
    baseGo();
    $('m').querySelectorAll('.row').forEach((el, i) => {
      const x = trips[i];
      if (x && !el.closest('#mine')) el.querySelector('div').innerHTML =
        `<b>${esc(x.from_place)} to ${esc(x.to_place)}</b><small>${x.mine ? 'Request from ' + esc(x.passenger) : 'Driver: ' + esc(x.driver)}, ${x.status}</small>`;
    });
  }
  if (tab === 'me') {
    $('m').querySelector('.promo')?.remove();
    const h1 = $('m').querySelector('h1');
    if (h1) h1.textContent = me ? me.name : 'Account';
    const out = [...$('m').querySelectorAll('.row')].find(e => (e.getAttribute('onclick') || '').includes('logged=false'));
    if (out) out.onclick = async () => { try { await api('/api/logout', {}); } catch {} me = null; location.reload(); };
  }
};
bell = () => msg('Notifications', 'Nothing new yet.');
