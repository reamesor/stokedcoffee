// Locks every /api/admin/* call. You must be logged in with the admin password.
import { json } from '../../../lib/shared.js';
import { isLoggedIn } from '../../../lib/auth.js';

export async function onRequest(ctx) {
  if (ctx.env.DEV_NO_AUTH === '1') return ctx.next(); // laptop testing only
  if (!ctx.env.ADMIN_PASSWORD) return json({ error: 'Admin password is not set yet. See README, step 4.', login: true }, 503);
  if (!(await isLoggedIn(ctx.request, ctx.env))) return json({ error: 'Please log in.', login: true }, 401);
  return ctx.next();
}
