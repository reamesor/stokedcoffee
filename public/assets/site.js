// Stoked Coffee, customer site script: next drop, live menu, sign-up and host forms.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 });
  const day = (date) => new Date(date + 'T12:00:00+08:00').toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', weekday: 'long', month: 'long', day: 'numeric' });
  const hm = (t) => { const [h, m] = String(t || '00:00').split(':').map(Number); const d = new Date(2000, 0, 1, h, m); return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: m ? '2-digit' : undefined }); };
  let skew = 0;

  async function getPublic() {
    const r = await fetch('/api/public', { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('offline');
    const d = await r.json();
    skew = d.now - Date.now();
    return d;
  }

  /* ---------- Next drop (home) ---------- */
  let timer;
  function clock(target, label) {
    return `<p class="clock-label">${esc(label)}</p><div class="clock" data-target="${target}" aria-live="off">
      <div><b data-u="d">--</b><span>Days</span></div><div><b data-u="h">--</b><span>Hours</span></div>
      <div><b data-u="m">--</b><span>Mins</span></div><div><b data-u="s">--</b><span>Secs</span></div></div>`;
  }
  function tick() {
    const c = $('.clock[data-target]'); if (!c) return;
    let ms = Number(c.dataset.target) - (Date.now() + skew);
    if (ms <= 0) { clearInterval(timer); setTimeout(initDrop, 1500); ms = 0; }
    const s = Math.floor(ms / 1000), v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    for (const [k, n] of Object.entries(v)) { const el = c.querySelector(`[data-u="${k}"]`); if (el) el.textContent = String(n).padStart(2, '0'); }
  }
  function ics(d) {
    const f = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Stoked Coffee//Pop-up//EN', 'BEGIN:VEVENT', `UID:stoked-${d.startAt}@stokedcoffee`,
      `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(d.startAt)}`, `DTEND:${f(d.endAt)}`, 'SUMMARY:Stoked Coffee pop-up',
      `LOCATION:${(d.location || d.area || 'Location drops the morning of').replace(/[,;]/g, ' ')}`, 'DESCRIPTION:Catch it or miss it. @stokedcoffee_', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'stoked-pop-up.ics'; a.click();
  }
  function renderDrop(d) {
    const el = $('#drop'); if (!el) return;
    const when = d.date ? `${day(d.date)}, ${hm(d.start)} to ${hm(d.end)}` : '';
    const name = d.name ? `<span>${esc(d.name)}</span>` : '';
    let pill = 'Next pop-up', live = false, title, meta = '', more = '', actions = '';
    const alerts = `<a class="btn" href="#list">Get the location first</a>`;
    if (d.phase === 'teased') {
      title = esc(day(d.date));
      meta = `<span>${esc(hm(d.start))} to ${esc(hm(d.end))}</span><span>${d.area ? 'Somewhere in ' + esc(d.area) : 'Somewhere near you'}. The pin drops the morning of.</span>${name}`;
      more = clock(d.revealAt, 'Location drops in');
      actions = alerts + `<button class="btn line" data-ics>Save the date</button>`;
    } else if (d.phase === 'revealed') {
      pill = 'Location is out'; title = `We land at ${esc(d.location || d.area)}`;
      meta = `<span>${esc(when)}</span>${name}`; more = clock(d.startAt, 'Pouring starts in');
      actions = (d.map ? `<a class="btn" href="${esc(d.map)}" target="_blank" rel="noopener">Open in Maps</a>` : '') + `<button class="btn line" data-ics>Add to calendar</button>`;
    } else if (d.phase === 'live') {
      pill = 'Pouring now'; live = true; title = `We’re at ${esc(d.location || d.area)}`;
      meta = `<span>Until ${esc(hm(d.end))} or till the beans run out.</span>${name}`;
      actions = d.map ? `<a class="btn" href="${esc(d.map)}" target="_blank" rel="noopener">Open in Maps</a>` : '';
    } else if (d.phase === 'vanished') {
      pill = 'Already gone'; title = 'Poured till dry.';
      meta = `<span>We packed up and vanished. Get on the list so you catch the next one.</span>`; actions = alerts;
    } else if (d.phase === 'brewing') {
      title = 'Something’s brewing.'; meta = `<span>The date drops two days out. The spot drops the morning of.</span>`;
      more = clock(d.teaseAt, 'Date drops in'); actions = alerts;
    } else {
      title = 'Catch us if you can.'; meta = `<span>Date: TBA. Location: TBA.</span><span>You’ll find out where when we do.</span>`; actions = alerts;
    }
    el.innerHTML = `<span class="status-pill ${live ? 'live' : ''}"><i></i>${esc(pill)}</span><h1 class="drop-title">${title}</h1>
      <div class="drop-meta">${meta}</div>${more}<div class="hero-actions">${actions}</div>`;
    const b = el.querySelector('[data-ics]'); if (b) b.onclick = () => ics(d);
    clearInterval(timer); if ($('.clock[data-target]')) { tick(); timer = setInterval(tick, 1000); }
  }
  async function initDrop() {
    try { const d = await getPublic(); renderDrop(d.drop); renderMenu(d.menu); }
    catch { renderDrop({ phase: 'soon' }); renderMenu(null); }
  }

  /* ---------- Menu ---------- */
  function renderMenu(menu) {
    for (const el of document.querySelectorAll('[data-menu]')) {
      if (!menu) { if (!el.dataset.static) el.innerHTML = '<p class="muted">The menu will be back in a moment. Refresh to try again.</p>'; continue; }
      const limit = Number(el.dataset.limit) || 0;
      const list = limit ? menu.filter((m) => m.cat !== 'Add-ons').slice(0, limit) : menu;
      if (!list.length) { el.innerHTML = '<p class="muted">The menu drops with the next pop-up.</p>'; continue; }
      const cats = [...new Set(list.map((m) => m.cat))];
      const row = (m) => `<div class="menu-item ${m.soldOut ? 'out' : ''}"><b>${esc(m.name)}${m.soldOut ? '<span class="tag">Sold out</span>' : ''}</b><span class="price">${peso(m.price)}</span>${m.desc ? `<p>${esc(m.desc)}</p>` : ''}</div>`;
      el.innerHTML = limit ? list.map(row).join('') : cats.map((c) => `<div class="menu-cat"><h3>${esc(c)}</h3>${list.filter((m) => m.cat === c).map(row).join('')}</div>`).join('');
    }
  }

  /* ---------- Forms ---------- */
  async function post(url, data) {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
  }
  for (const f of document.querySelectorAll('form[data-post]')) {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = f.querySelector('.form-msg'), btn = f.querySelector('button[type=submit]');
      btn.disabled = true; msg.textContent = 'Sending…';
      try { await post(f.dataset.post, Object.fromEntries(new FormData(f))); f.reset(); msg.textContent = f.dataset.done; }
      catch (err) { msg.textContent = err.message; }
      btn.disabled = false;
    });
  }

  if ($('#drop') || $('[data-menu]')) initDrop();
  if ($('#drop')) setInterval(initDrop, 60000);
})();
