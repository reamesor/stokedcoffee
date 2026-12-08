// Locks every /api/admin/* call to the people allowed in Cloudflare Access.
// Cloudflare Access signs each request with a token; we check that signature here,
// so the admin data stays locked even if someone skips the login page.
import { json } from '../../../lib/shared.js';

const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
let certCache = { at: 0, keys: [] };

async function verify(token, env) {
  const team = String(env.ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) throw new Error('bad token');
  const header = JSON.parse(new TextDecoder().decode(b64u(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64u(p)));

  if (Date.now() - certCache.at > 3600e3) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
    certCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = certCache.keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('bad signature');

  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) throw new Error('wrong audience');
  if (payload.iss !== `https://${team}`) throw new Error('wrong issuer');
  if (!payload.exp || payload.exp * 1000 < Date.now()) throw new Error('expired');
  return String(payload.email || '').toLowerCase();
}

export async function onRequest(ctx) {
  const { request, env } = ctx;
  if (env.DEV_NO_AUTH === '1') { ctx.data.email = 'dev@local'; return ctx.next(); } // local testing only

  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAILS)
    return json({ error: 'Admin login is not set up yet. See README, step 4.' }, 503);

  const token = request.headers.get('cf-access-jwt-assertion') ||
    (request.headers.get('cookie') || '').match(/CF_Authorization=([^;]+)/)?.[1];
  if (!token) return json({ error: 'Please sign in.' }, 401);

  try {
    const email = await verify(token, env);
    const allowed = env.ADMIN_EMAILS.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (!allowed.includes(email)) return json({ error: 'This email is not on the admin list.' }, 403);
    ctx.data.email = email;
  } catch {
    return json({ error: 'Your sign-in expired. Reload the page.' }, 401);
  }
  return ctx.next();
}
