// Admin API (signed-in only, see _middleware.js)
//   GET  /api/admin/sync?since=<ms>   everything changed since that time
//   POST /api/admin/write             { ops: [{ col, id, data } | { col, id, del: true }] }
//   GET  /api/admin/signups           alerts list
//   GET  /api/admin/inquiries         host requests
//   POST /api/admin/inquiry           { id, status } or { id, del: true }
import { json, body, COLLECTIONS } from '../../../lib/shared.js';

export async function onRequest({ request, env, params, data }) {
  const route = (params.path || []).join('/');
  const m = request.method;

  if (route === 'sync' && m === 'GET') {
    const since = Number(new URL(request.url).searchParams.get('since')) || 0;
    const { results } = await env.DB.prepare('SELECT col, id, data, updated, deleted FROM docs WHERE updated >= ? ORDER BY updated').bind(since).all();
    return json({ now: Date.now(), email: data.email, docs: results.map((r) => ({ col: r.col, id: r.id, updated: r.updated, deleted: !!r.deleted, data: r.deleted ? null : JSON.parse(r.data) })) });
  }

  if (route === 'write' && m === 'POST') {
    let b;
    try { b = await body(request, 900000); } catch { return json({ error: 'Bad request' }, 400); }
    const ops = Array.isArray(b.ops) ? b.ops.slice(0, 200) : [];
    let t = Date.now();
    const stmts = [];
    for (const o of ops) {
      if (!COLLECTIONS.includes(o.col) || typeof o.id !== 'string' || !o.id || o.id.length > 80) continue;
      const updated = t++;
      if (o.del) stmts.push(env.DB.prepare("INSERT INTO docs (col,id,data,updated,deleted) VALUES (?,?,'{}',?,1) ON CONFLICT(col,id) DO UPDATE SET data='{}', updated=excluded.updated, deleted=1").bind(o.col, o.id, updated));
      else stmts.push(env.DB.prepare('INSERT INTO docs (col,id,data,updated,deleted) VALUES (?,?,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, updated=excluded.updated, deleted=0').bind(o.col, o.id, JSON.stringify({ ...o.data, id: o.id }), updated));
    }
    if (stmts.length) await env.DB.batch(stmts);
    return json({ ok: true, saved: stmts.length });
  }

  if (route === 'signups' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT email, ig, created FROM signups ORDER BY created DESC').all();
    return json({ signups: results });
  }

  if (route === 'inquiries' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, data, created, status FROM inquiries ORDER BY created DESC').all();
    return json({ inquiries: results.map((r) => ({ id: r.id, created: r.created, status: r.status, ...JSON.parse(r.data) })) });
  }

  if (route === 'inquiry' && m === 'POST') {
    let b;
    try { b = await body(request, 2000); } catch { return json({ error: 'Bad request' }, 400); }
    if (b.del) await env.DB.prepare('DELETE FROM inquiries WHERE id = ?').bind(String(b.id)).run();
    else await env.DB.prepare('UPDATE inquiries SET status = ? WHERE id = ?').bind(String(b.status || 'new').slice(0, 20), String(b.id)).run();
    return json({ ok: true });
  }

  return json({ error: 'Not found' }, 404);
}
