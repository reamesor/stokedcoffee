// Admin login: one shared password (ADMIN_PASSWORD secret in Cloudflare).
// A signed cookie keeps you logged in for 30 days. Changing the password logs everyone out.
const enc = new TextEncoder();
const COOKIE = 'stoked_admin';
const DAYS = 30;

async function key(secret) {
  return crypto.subtle.importKey('raw', enc.encode('stoked:' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function makeCookie(env) {
  const exp = Date.now() + DAYS * 864e5;
  const sig = hex(await crypto.subtle.sign('HMAC', await key(env.ADMIN_PASSWORD), enc.encode(String(exp))));
  return `${COOKIE}=${exp}.${sig}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

export async function isLoggedIn(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get('cookie') || '').match(new RegExp(COOKIE + '=(\\d+)\\.([0-9a-f]{64})'));
  if (!m || Number(m[1]) < Date.now()) return false;
  const sig = new Uint8Array(m[2].match(/../g).map((h) => parseInt(h, 16)));
  return crypto.subtle.verify('HMAC', await key(env.ADMIN_PASSWORD), sig, enc.encode(m[1]));
}

// Compare without leaking timing.
export async function passwordOk(given, env) {
  if (!env.ADMIN_PASSWORD || typeof given !== 'string') return false;
  const k = await key('cmp');
  const [a, b] = await Promise.all([given, env.ADMIN_PASSWORD].map((s) => crypto.subtle.sign('HMAC', k, enc.encode(s))));
  return hex(a) === hex(b);
}
