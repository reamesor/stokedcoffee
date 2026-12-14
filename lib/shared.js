// Shared helpers for the Pages Functions.

export const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

export const COLLECTIONS = ['items', 'ingredients', 'orders', 'expenses', 'events', 'settings', 'notes', 'mods', 'chats', 'money'];

// Turn "2026-12-13" + "14:00" into a Date in Philippine time (UTC+8).
export function manila(date, time) {
  if (!date) return null;
  const t = /^\d{2}:\d{2}$/.test(time || '') ? time : '00:00';
  const d = new Date(`${date}T${t}:00+08:00`);
  return isNaN(d) ? null : d;
}

export async function readDocs(env, col) {
  const { results } = await env.DB.prepare('SELECT id, data FROM docs WHERE col = ? AND deleted = 0').bind(col).all();
  return results.map((r) => ({ ...JSON.parse(r.data), id: r.id }));
}

export async function readDoc(env, col, id) {
  const r = await env.DB.prepare('SELECT data FROM docs WHERE col = ? AND id = ? AND deleted = 0').bind(col, id).first();
  return r ? JSON.parse(r.data) : null;
}

export async function body(request, max = 20000) {
  const text = await request.text();
  if (text.length > max) throw new Error('Too large');
  return JSON.parse(text || '{}');
}

export const clean = (v, n = 200) => String(v ?? '').trim().slice(0, n);
