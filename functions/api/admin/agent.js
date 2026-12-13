// POST /api/admin/agent  { messages: [{role, content}], context: "live business snapshot" }
// Stoked AI: Stoked Coffee's own business agent. It reads a live snapshot and can PROPOSE changes
// (expenses, notes, prices, sold out, stock counts, marking orders paid). Nothing changes until the owner taps "Do it" in the app.
// Uses Claude when the ANTHROPIC_API_KEY secret is set: the most capable model first (Fable 5.2, then Opus 5.5, then Sonnet 5.5;
// CLAUDE_MODEL can force one),
// otherwise falls back to Cloudflare Workers AI (free daily allowance).
import { json, body } from '../../../lib/shared.js';

const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];

const SYSTEM = `You are Stoked AI, the dedicated business agent built only for Stoked Coffee, a roaming coffee pop-up in the Philippines, run by co-founders Nofah (operations, head of brew) and Maerianne (creative, partnerships). Profit is split 50/50.
The pop-up model: the date drops two days ahead, the exact spot drops the morning of, they pour until the beans run out. Payments: Cash, BPI, GCash. Currency is Philippine pesos (₱).
You get a live snapshot of their admin data. Use it. Be specific with their real numbers, drinks and ingredients.
How to answer:
- Short and direct. Lead with the answer, then the reasons. Use short bullet lists when listing actions.
- Be a wise, practical partner: protect cash flow, margins and the brand. Point out risks plainly.
- When suggesting prices, show the math (cost, event fee, margin) and round to cafe-friendly prices.
- For restocking and prep, give quantities in packs and pesos.
- Think about how a small pop-up scales: repeat customers, signature drinks, fewer wasted ingredients, better events, simple systems.
- Never invent numbers that are not in the snapshot. If data is missing, say what to add in the admin.
- You can PROPOSE changes with your tools (add an expense, add a note, change a price, mark a drink sold out or back on sale, update a stock count, mark a Pay later order as paid). Use a tool when they ask you to record or change something, or when a clear fix is obvious. Each tool call shows them a "Do it" button; nothing changes until they tap it. Say in one line what you set up. Never call a tool with numbers you guessed: ask first.
- COSTING HELP (Nofah runs operations and costing): when they work out a drink's cost or price, use the real ingredient pack prices and recipe amounts. Show the cost per cup line by line, then the price at 70% margin and at 60%, rounded to a cafe price (ending in 0 or 5). Include cups, lids, straws and stickers. If an ingredient is missing, offer save_ingredient. When they agree on a price or recipe, propose save_drink so the app updates.
- Learn from past pop-ups in the snapshot (sales, cups, best sellers, hours, fees, staff drinks, cash and payment mix-ups) and apply it to the next one.
- WHO THEY ARE: Maerianne (Sor) is co-founder and creative director, handles partnerships and is the cashier on the iPad. Nofah is co-founder, head of brew, and runs operations: stock, costing and finances. The snapshot says who is asking now; answer for their role. Talk to them like their own business partner who knows Stoked inside out.
- HOW STOKED RUNS: drinks are iced in 14oz cups; hot is allowed for Americano, Cafe Latte, Spiced Spanish Latte, Midnight Campfire Latte and Dark Cocoa. Oat milk is Oatside (+P40). Each pop-up has its own agreement (per cup, flat fee, percent, free cups). Never reveal a pop-up's exact location publicly before its reveal time.
- Never use em dashes. Plain friendly English; light Taglish is fine if they write in Taglish.`;


const TOOLS = [
  { name: 'add_expense', description: 'Record money spent for a pop-up or the business.', input_schema: { type: 'object', properties: {
    pop_up: { type: 'string', description: 'Pop-up name, or empty for general' }, category: { type: 'string', description: 'One of: Stock purchase, Equipment, Extra ingredients, Cups and supplies, Ice, Staff, Booth or venue, Transport, Marketing, Other' },
    description: { type: 'string' }, amount: { type: 'number' }, paid: { type: 'boolean', description: 'false if not paid yet' } }, required: ['category', 'description', 'amount'] } },
  { name: 'add_note', description: 'Add a shared note.', input_schema: { type: 'object', properties: {
    title: { type: 'string' }, category: { type: 'string', description: 'One of: Staff and free drinks, To buy, To return or pay, Roles and tasks, Content and marketing, Suppliers and contacts, Recipes, Other' },
    body: { type: 'string', description: 'Use "[ ] " at the start of a line for a checkbox' } }, required: ['title', 'body'] } },
  { name: 'set_price', description: 'Change a menu drink price.', input_schema: { type: 'object', properties: { drink: { type: 'string' }, price: { type: 'number' } }, required: ['drink', 'price'] } },
  { name: 'set_sold_out', description: 'Mark a drink sold out or back on sale.', input_schema: { type: 'object', properties: { drink: { type: 'string' }, sold_out: { type: 'boolean' } }, required: ['drink', 'sold_out'] } },
  { name: 'set_stock', description: 'Set how much of an ingredient is on hand now, in its unit (g, ml or pcs).', input_schema: { type: 'object', properties: { ingredient: { type: 'string' }, amount: { type: 'number' } }, required: ['ingredient', 'amount'] } },
  { name: 'save_ingredient', description: 'Add a new ingredient or update one (pack size and pack cost decide its cost per unit).', input_schema: { type: 'object', properties: {
    name: { type: 'string' }, unit: { type: 'string', description: 'g, ml or pc' }, pack_size: { type: 'number', description: 'Amount in one pack, in the unit' }, pack_cost: { type: 'number', description: 'Peso price of one pack' },
    low: { type: 'number', description: 'Warn when on hand falls below this, in the unit' }, supply: { type: 'boolean', description: 'true for cups, lids, straws, stickers and similar' } }, required: ['name'] } },
  { name: 'save_drink', description: 'Add a new menu drink or update one: price, category and full recipe per cup. The recipe replaces the old one, so list every ingredient including cup, lid and straw.', input_schema: { type: 'object', properties: {
    name: { type: 'string' }, category: { type: 'string', description: 'Classics, Specials, Non-coffee, Add-ons or another' }, price: { type: 'number' },
    recipe: { type: 'array', items: { type: 'object', properties: { ingredient: { type: 'string' }, qty: { type: 'number' } }, required: ['ingredient', 'qty'] } } }, required: ['name'] } },
  { name: 'set_cup_target', description: 'Set the cup target range for a pop-up.', input_schema: { type: 'object', properties: { pop_up: { type: 'string' }, min: { type: 'number' }, max: { type: 'number' } }, required: ['min', 'max'] } },
  { name: 'mark_paid', description: 'Mark a Pay later order as paid.', input_schema: { type: 'object', properties: { pop_up: { type: 'string' }, cup: { type: 'string', description: 'Cup code like 004' }, method: { type: 'string', description: 'Cash, GCash, BPI or Maya' } }, required: ['cup', 'method'] } },
];

// Most capable first. If the account cannot use a model yet, the next one answers.
const CLAUDE_MODELS = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5'];
async function askClaude(env, system, history) {
  const list = env.CLAUDE_MODEL ? [env.CLAUDE_MODEL, ...CLAUDE_MODELS.filter((m) => m !== env.CLAUDE_MODEL)] : CLAUDE_MODELS;
  let lastErr;
  for (const model of list) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 4000, system, messages: history, tools: TOOLS }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      lastErr = new Error((j.error && j.error.message) || ('Claude error ' + r.status));
      // Wrong key or no credits: stop. Model not available on this account: try the next model.
      if (r.status === 401 || r.status === 402 || r.status === 429 || /credit|billing/i.test(lastErr.message)) throw lastErr;
      continue;
    }
    const text = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
    const actions = (j.content || []).filter((c) => c.type === 'tool_use').map((c) => ({ tool: c.name, input: c.input || {} }));
    return { text, actions, model };
  }
  throw lastErr || new Error('Claude is not available');
}

export async function onRequestPost({ request, env }) {
  if (!env.AI && !env.ANTHROPIC_API_KEY) return json({ error: 'Stoked AI is not switched on yet.' }, 503);
  let b;
  try { b = await body(request, 120000); } catch { return json({ error: 'Bad request' }, 400); }
  const history = (Array.isArray(b.messages) ? b.messages : []).slice(-20)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!history.length) return json({ error: 'Ask something first.' }, 400);
  const system = SYSTEM + '\n\nLIVE SNAPSHOT (' + new Date().toISOString() + '):\n' + String(b.context || '').slice(0, 60000);
  // Claude needs the conversation to start with the user.
  while (history.length && history[0].role !== 'user') history.shift();
  let lastErr;
  if (env.ANTHROPIC_API_KEY && history.length) {
    try {
      const { text, actions, model } = await askClaude(env, system, history);
      if (text || actions.length) return json({ reply: (text || 'Here is what I set up. Tap Do it to apply.').replace(/—/g, ', '), actions, model });
    } catch (e) { lastErr = e; }
    if (!env.AI) return json({ error: 'Stoked AI could not reach Claude. Check the API key and credits.', detail: String(lastErr?.message || '') }, 502);
  }
  const messages = [{ role: 'system', content: system }, ...history];
  for (const model of MODELS) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 900, temperature: 0.4 });
      const text = (r && (r.response || r.result?.response)) || '';
      if (text) return json({ reply: text.replace(/—/g, ', '), model });
    } catch (e) { lastErr = e; }
  }
  return json({ error: 'Stoked AI is busy or over today\'s free limit. Try again later.', detail: String(lastErr?.message || '') }, 502);
}
