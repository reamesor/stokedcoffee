// GET /api/public
// What customers see: the live menu and the next pop-up.
// The exact location is only sent once its reveal time has passed, so it can't be found early.
import { json, readDocs, readDoc, manila } from '../../lib/shared.js';

export async function onRequestGet({ env }) {
  const now = Date.now();
  const [items, settings, mods] = await Promise.all([readDocs(env, 'items'), readDoc(env, 'settings', 'main'), readDocs(env, 'mods')]);

  const menu = items
    .filter((i) => i.active !== false && i.public !== false)
    .map((i) => ({ name: i.name, cat: i.cat || 'Other', price: Number(i.price) || 0, desc: i.desc || '', soldOut: !!i.soldOut, sort: Number(i.sort) || 0 }))
    .sort((a, b) => (a.cat === 'Add-ons') - (b.cat === 'Add-ons') || a.cat.localeCompare(b.cat) || a.sort - b.sort || a.name.localeCompare(b.name));

  let drop = { phase: 'soon' };
  const evId = settings && settings.publicEvent;
  const ev = evId ? await readDoc(env, 'events', evId) : null;

  if (ev && ev.date) {
    const start = manila(ev.date, ev.start || '14:00');
    const end = manila(ev.date, ev.end || '20:00');
    const reveal = manila(ev.date, ev.reveal || '07:00');
    const teaseHrs = Number(ev.teaseHours) >= 0 && ev.teaseHours !== '' && ev.teaseHours != null ? Number(ev.teaseHours) : 48;
    const tease = new Date(start.getTime() - teaseHrs * 3600e3);

    const base = { name: ev.publicName || '', area: ev.area || '', date: ev.date, start: ev.start || '14:00', end: ev.end || '20:00',
      teaseAt: tease.getTime(), revealAt: reveal.getTime(), startAt: start.getTime(), endAt: end.getTime() };

    if (ev.closed || now >= end.getTime()) drop = { phase: 'vanished', date: ev.date, area: ev.area || '' };
    else if (now < tease.getTime()) drop = { phase: 'brewing', teaseAt: tease.getTime() };
    else if (now < reveal.getTime()) drop = { phase: 'teased', ...base };
    else {
      const withSpot = { ...base, location: ev.loc || '', map: /^https:\/\//.test(ev.map || '') ? ev.map : '' };
      drop = now < start.getTime() ? { phase: 'revealed', ...withSpot } : { phase: 'live', ...withSpot };
    }
  }

  const swaps = mods.filter((m) => m.active !== false).map((m) => ({ name: m.name, price: Number(m.price) || 0 }));
  const pays = Array.isArray(settings && settings.pays) ? settings.pays.filter((x) => typeof x === 'string').slice(0, 6) : ['Cash', 'BPI', 'GCash'];
  return json({ now, menu, drop, swaps, pays }, 200, { 'cache-control': 'public, max-age=20' });
}
