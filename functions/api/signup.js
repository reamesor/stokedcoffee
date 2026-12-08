// POST /api/signup  { email, ig }
// Adds someone to the "tell me where you land" list.
import { json, body, clean } from '../../lib/shared.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await body(request, 2000); } catch { return json({ error: 'Bad request' }, 400); }
  if (b.website) return json({ ok: true }); // bot trap: real people never fill this hidden field
  const email = clean(b.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Check your email address.' }, 400);
  const ig = clean(b.ig, 60).replace(/^@/, '');
  await env.DB.prepare('INSERT INTO signups (email, ig, created) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET ig = COALESCE(NULLIF(excluded.ig, \'\'), signups.ig)')
    .bind(email, ig, Date.now()).run();
  return json({ ok: true });
}
