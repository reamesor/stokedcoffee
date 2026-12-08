// POST /api/host
// A cafe, event or brand asking Stoked to pop up at their place.
import { json, body, clean } from '../../lib/shared.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await body(request, 6000); } catch { return json({ error: 'Bad request' }, 400); }
  if (b.website) return json({ ok: true });
  const d = {
    name: clean(b.name, 120), email: clean(b.email, 160), phone: clean(b.phone, 40), type: clean(b.type, 40),
    date: clean(b.date, 20), turnout: clean(b.turnout, 40), place: clean(b.place, 200), details: clean(b.details, 2000),
  };
  if (!d.name || !(d.email || d.phone)) return json({ error: 'Add your name and an email or phone number.' }, 400);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  await env.DB.prepare('INSERT INTO inquiries (id, data, created) VALUES (?, ?, ?)').bind(id, JSON.stringify(d), Date.now()).run();
  return json({ ok: true });
}
