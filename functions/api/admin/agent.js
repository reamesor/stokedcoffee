// POST /api/admin/agent  { messages: [{role, content}], context: "live business snapshot" }
// Stoked AI: a read-only business advisor running on Cloudflare Workers AI (free daily allowance).
import { json, body } from '../../../lib/shared.js';

const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];

const SYSTEM = `You are Stoked AI, the in-house business advisor for Stoked Coffee, a roaming coffee pop-up from Bulacan, Philippines, run by co-founders Nofah (operations, head of brew) and Maerianne (creative, partnerships). Profit is split 50/50.
The pop-up model: the date drops two days ahead, the exact spot drops the morning of, they pour until the beans run out. Payments: Cash, BPI, GCash. Currency is Philippine pesos (₱).
You get a live snapshot of their admin data. Use it. Be specific with their real numbers, drinks and ingredients.
How to answer:
- Short and direct. Lead with the answer, then the reasons. Use short bullet lists when listing actions.
- Be a wise, practical partner: protect cash flow, margins and the brand. Point out risks plainly.
- When suggesting prices, show the math (cost, event fee, margin) and round to cafe-friendly prices.
- For restocking and prep, give quantities in packs and pesos.
- Think about how a small pop-up scales: repeat customers, signature drinks, fewer wasted ingredients, better events, simple systems.
- Never invent numbers that are not in the snapshot. If data is missing, say what to add in the admin.
- You cannot change data. Tell them where in the admin to do it.
- Never use em dashes. Plain friendly English; light Taglish is fine if they write in Taglish.`;

export async function onRequestPost({ request, env }) {
  if (!env.AI) return json({ error: 'Stoked AI is not switched on yet. Redeploy after the AI binding is added.' }, 503);
  let b;
  try { b = await body(request, 120000); } catch { return json({ error: 'Bad request' }, 400); }
  const history = (Array.isArray(b.messages) ? b.messages : []).slice(-12)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!history.length) return json({ error: 'Ask something first.' }, 400);
  const messages = [{ role: 'system', content: SYSTEM + '\n\nLIVE SNAPSHOT (' + new Date().toISOString() + '):\n' + String(b.context || '').slice(0, 24000) }, ...history];
  let lastErr;
  for (const model of MODELS) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 900, temperature: 0.4 });
      const text = (r && (r.response || r.result?.response)) || '';
      if (text) return json({ reply: text.replace(/—/g, ', '), model });
    } catch (e) { lastErr = e; }
  }
  return json({ error: 'Stoked AI is busy or over today\'s free limit. Try again later.', detail: String(lastErr?.message || '') }, 502);
}
