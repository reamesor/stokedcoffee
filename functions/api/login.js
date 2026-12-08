// POST /api/login { password }  and  DELETE /api/login (log out)
import { json, body } from '../../lib/shared.js';
import { makeCookie, clearCookie, passwordOk } from '../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await body(request, 1000); } catch { return json({ error: 'Bad request' }, 400); }
  if (!env.ADMIN_PASSWORD) return json({ error: 'Admin password is not set yet.' }, 503);
  if (!(await passwordOk(b.password, env))) {
    await new Promise((r) => setTimeout(r, 900)); // slows down guessing
    return json({ error: 'Wrong password.' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': await makeCookie(env) });
}

export async function onRequestDelete() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
}
