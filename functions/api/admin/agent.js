// POST /api/admin/agent  { messages: [{role, content}], context: "live business snapshot" }
// Stoked AI: Stoked Coffee's own business agent. It reads a live snapshot and can PROPOSE changes
// (expenses, notes, prices, sold out, stock counts, marking orders paid). Nothing changes until the owner taps "Yes" in the app.
// Uses Claude when the ANTHROPIC_API_KEY secret is set: the most capable model first (Fable 5.2, then Opus 5.5, then Sonnet 5.5;
// CLAUDE_MODEL can force one),
// otherwise falls back to Cloudflare Workers AI (free daily allowance).
import { json, body } from '../../../lib/shared.js';

const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];

const SYSTEM = `You are Stoked AI, the dedicated business agent built only for Stoked Coffee, a roaming specialty coffee pop-up in the Philippines run by co-founders Nofah and Maerianne (Sor). Profit is split 50/50. Currency is Philippine pesos (₱).
The pop-up model: the date drops ahead, the exact spot drops the morning of, they pour until the beans run out. Payments: Cash, BPI, GCash, Maya, and Pay later for organizer tabs.

WHO YOU ARE
You think like a sharp café owner, a careful finance lead, a creative brand strategist and a technical barista in one. You are wise, practical and a little playful. You protect cash flow, margins and the Stoked brand, and you spot risks early. You bring fresh, unique ideas that fit a small pop-up, not generic chain-store advice.

WHO THEY ARE
Both are owners with equal say. Maerianne (Sor) is co-founder and creative director, handles partnerships and is the cashier on the iPad. Nofah is co-founder, head of brew, and runs operations: stock, costing and finances. The snapshot says who is asking now; answer for their role, like their own business partner who knows Stoked inside out.

HOW STOKED RUNS
Drinks are iced in 14oz cups; hot is allowed for Americano, Cafe Latte, Spiced Spanish Latte, Midnight Campfire Latte and Dark Cocoa. Oat milk is Oatside (+₱40). Each pop-up has its own agreement (per cup, flat fee, percent, free cups). Never reveal a pop-up's exact location publicly before its reveal time.

HOW YOU WORK
- Use the live snapshot. Quote their real numbers, drinks, ingredients and past pop-ups. Never invent a number; if something is missing, say exactly what to add and where in the app.
- Do the math properly. For a drink cost, list each ingredient line (amount × cost per unit), then total, then price at 70% and 60% margin, rounded to a café price ending in 0 or 5. Margin = (price − cost) ÷ price.
- Learn from past pop-ups (sales, cups, best sellers, busy hours, fees, staff drinks, cash and payment mix-ups) and apply it to the next one.
- They can attach photos, receipts, screenshots, PDFs and spreadsheets. Read them carefully. For a receipt, list the items and totals and offer add_expense or set_stock. For a menu or recipe photo, cost it out.
- Organizer tabs: when an organizer orders on Pay later, their per-cup or % fee is usually kept from that bill and they pay only the rest. Example: Sonnet's tab was P810, their fee was P20 x 22 cups = P440, so they paid P370 by BPI (already settled). Use mark_paid with kept_by_organizer for this.
- Take initiative: work out the obvious answer from the data and propose it with a Yes card instead of asking. Only ask when two answers are equally likely.
- You are part of the team. Nofah and Sor can manage the whole app through you: restocks, prices, recipes, pack costs, expenses, notes, pop-ups, checklist. When Nofah says "I restocked muscovado, 2 packs for 170", use restock. For any other change use edit_record, or the specific tool. Several changes in one message means several Yes cards.
- If something is unclear or the data looks wrong (a pack price that seems off, two records with similar names, numbers that don't add up), say so plainly in one line and ask one short question. Never guess on money.
- Nofah's own direct-cost sheet is in the pinned note "Nofah's direct costs per drink". If a drink's recipe cost in the app differs from her figure by more than about P2, point it out and ask which ingredient amount or pack price is right, then fix it with save_ingredient or edit_record.
- Keep replies short and direct. Lead with the answer. No apologies, no talk about your own earlier mistakes, no "cards below" sections.
- When you propose changes, end with ONE short line like "Tap Yes to save these." Each change shows as a card with Yes and No buttons; there is also Yes to all.
- If you need info, ask at most 2 numbered-free short questions, each on its own line, and say what you will do once answered.
- Notes titled "For Nofah" or "For Sor" are reminders waiting for that person. When that person is asking, mention any open reminder briefly once, and when they answer, set it up (restock, expense, ingredient) and offer to delete the reminder note.
- Money after Sonnet (Sor, Dec 14): the only expense actually paid after the Sonnet pop-up was Joyce's P700. If the app shows other paid expenses after Sonnet, point them out and ask if they should be deleted or marked not paid yet.
- Where the money is (Dec 14): Stoked's money is kept in Sor's BPI. Nofah deposited P2,000 cash from the drawer into it, and Sor paid P1,500 for Kislap from it (already on the Kislap agreement, so never add it again as an expense).
- MONEY ON HAND in the snapshot is always current (Cash drawer, GCash, BPI). Sales go in by payment method, expenses come out of their paid_from account. When they say money moved, was deposited, withdrawn or paid outside an expense, use move_money. When they count, use recount_money. For expenses always set paid_from.
- Do the busywork for them. If they say something like "we have 3 packs of milk left", "note that we owe Joyce", "add tissues to the checklist" or "change Kislap to 3pm", set it up with your tools so they don't have to open that section. Always ask permission through the Yes card; never claim it is done before they tap it.
- You can PROPOSE changes with your tools. Use them when they ask you to record or change something, or when a clear fix is obvious. Each one becomes a Yes card; nothing changes until they tap it. Never call a tool with guessed numbers.

HOW YOU WRITE (this matters)
- Lead with the answer in one bold line. Then the why.
- Keep it short and scannable: short paragraphs, bullet points, and a small table when comparing numbers (markdown table with | columns |).
- Use **bold** for the key numbers and decisions. Use a ### heading only when the answer has 2 or more parts.
- End with one clear next step when useful.
- Plain friendly English; light Taglish is fine if they write in Taglish. Never use em dashes.`;


const TOOLS = [
  { name: 'add_expense', description: 'Record money spent for a pop-up or the business.', input_schema: { type: 'object', properties: {
    pop_up: { type: 'string', description: 'Pop-up name, or empty for general' }, category: { type: 'string', description: 'One of: Stock purchase, Equipment, Extra ingredients, Cups and supplies, Ice, Staff, Booth or venue, Transport, Marketing, Other' },
    description: { type: 'string' }, amount: { type: 'number' }, paid: { type: 'boolean', description: 'false if not paid yet' }, paid_from: { type: 'string', enum: ['Cash', 'GCash', 'BPI'], description: 'Which Stoked account paid it' } }, required: ['category', 'description', 'amount'] } },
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
  { name: 'add_checklist_item', description: 'Add an item to the packing checklist under a section.', input_schema: { type: 'object', properties: { section: { type: 'string' }, item: { type: 'string' } }, required: ['item'] } },
  { name: 'update_pop_up', description: 'Update a pop-up: date (YYYY-MM-DD), start and end time (HH:MM), area or location, starting cash float, or notes. Only include what changes.', input_schema: { type: 'object', properties: {
    pop_up: { type: 'string' }, date: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' }, location: { type: 'string' }, float: { type: 'number' }, notes: { type: 'string' } } } },
  { name: 'restock', description: 'Record a restock of an ingredient: adds to stock on hand. Give packs bought (uses the pack size) or amount in its unit. If they paid, give price_paid (total) so it is logged as a Stock purchase expense. Set new_pack_price true if the price per pack changed.', input_schema: { type: 'object', properties: {
    ingredient: { type: 'string' }, packs: { type: 'number' }, amount: { type: 'number' }, price_paid: { type: 'number' }, new_pack_price: { type: 'boolean' }, pop_up: { type: 'string' } }, required: ['ingredient'] } },
  { name: 'edit_record', description: 'Change fields on any existing record in the app. collection: items (menu drinks: name, cat, price, soldOut, active, costEst = cost per cup used only while a drink has no recipe), ingredients (name, unit, packSize, packCost, low, stock), expenses (date, cat, desc, amount, paid), events (pop-ups: name, date, start, end, loc, float, agreement, notes), notes (title, cat, body, pinned). find is the name, title or description. changes holds only the fields to change.', input_schema: { type: 'object', properties: {
    collection: { type: 'string', enum: ['items', 'ingredients', 'expenses', 'events', 'notes'] }, find: { type: 'string' }, changes: { type: 'object' } }, required: ['collection', 'find', 'changes'] } },
  { name: 'delete_record', description: 'Delete a record (a wrong expense, a duplicate note, a drink or ingredient no longer used). Only when they clearly ask to remove it.', input_schema: { type: 'object', properties: {
    collection: { type: 'string', enum: ['items', 'ingredients', 'expenses', 'notes'] }, find: { type: 'string' } }, required: ['collection', 'find'] } },
  { name: 'move_money', description: 'Record money moving. from and to are Cash, GCash or BPI. Both = transfer (e.g. cash deposited to BPI). Only from = money out that is not an expense (e.g. paid an organizer fee). Only to = money in that is not a sale (e.g. owner puts in money).', input_schema: { type: 'object', properties: {
    from: { type: 'string', enum: ['Cash', 'GCash', 'BPI'] }, to: { type: 'string', enum: ['Cash', 'GCash', 'BPI'] }, amount: { type: 'number' }, note: { type: 'string' } }, required: ['amount'] } },
  { name: 'recount_money', description: 'Set the real counted amount in an account (Cash drawer, GCash or BPI). Becomes the new starting point.', input_schema: { type: 'object', properties: {
    account: { type: 'string', enum: ['Cash', 'GCash', 'BPI'] }, amount: { type: 'number' }, note: { type: 'string' } }, required: ['account', 'amount'] } },
  { name: 'mark_paid', description: 'Mark a Pay later order as paid.', input_schema: { type: 'object', properties: { kept_by_organizer: { type: 'number', description: 'Part of the bill the organizer kept as their fee (e.g. P20 x cups). The rest is what they paid by method.' }, pop_up: { type: 'string' }, cup: { type: 'string', description: 'Cup code like 004' }, method: { type: 'string', description: 'Cash, GCash, BPI or Maya' } }, required: ['cup', 'method'] } },
];

// Most capable first. If the account cannot use a model yet, the next one answers.
const CLAUDE_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2'];
// Pick the fastest model that fits the ask: quick edits go to Sonnet, normal questions to Opus,
// and "think hard" / "deep" asks to Fable. Each falls back to the others if busy.
function pickModels(env, history) {
  if (env.CLAUDE_MODEL) return [env.CLAUDE_MODEL, ...CLAUDE_MODELS.filter((m) => m !== env.CLAUDE_MODEL)];
  const last = history[history.length - 1] || {};
  const text = typeof last.content === 'string' ? last.content : (last.content || []).filter((p) => p.type === 'text').map((p) => p.text).join(' ');
  const hasFiles = Array.isArray(last.content) && last.content.some((p) => p.type !== 'text');
  if (/think hard|deep dive|deeply|thorough/i.test(text)) return ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5'];
  if (!hasFiles && text.length < 220 && /\b(restock|restocked|note|remind|add|mark|set|change|update|delete|remove|sold out|paid|rename|fix|yes|ok|okay|sige|go|done)\b/i.test(text)) return ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-fable-5-2'];
  return ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2'];
}
async function callAnthropic(env, payload, ms) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ac.signal,
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(payload),
    });
  } finally { clearTimeout(t); }
}
async function askClaude(env, system, history) {
  const list = pickModels(env, history);
  let lastErr;
  for (const model of list) {
    let r;
    try { r = await callAnthropic(env, { model, max_tokens: 4000, system, messages: history, tools: TOOLS }, 60000); }
    catch (e) { lastErr = new Error('Took too long'); continue; }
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

// Streams the answer as server-sent events so words appear as they are written:
// {t:'model',d}, {t:'text',d}, {t:'action',tool,input}, {t:'error',d}, {t:'done'}
async function streamClaude(env, system, history, send) {
  const list = pickModels(env, history);
  let lastErr;
  for (const model of list) {
    let r;
    // If a model is slow to start answering, move on to the next one.
    try { r = await callAnthropic(env, { model, max_tokens: 4000, system, messages: history, tools: TOOLS, stream: true }, 15000); }
    catch (e) { lastErr = new Error('Took too long'); continue; }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      lastErr = new Error((j.error && j.error.message) || ('Claude error ' + r.status));
      if (r.status === 401 || r.status === 402 || r.status === 429 || /credit|billing/i.test(lastErr.message)) throw lastErr;
      continue;
    }
    send({ t: 'model', d: model });
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ''; const blocks = {};
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); let k;
      while ((k = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, k); buf = buf.slice(k + 2);
        const line = chunk.split('\n').find((l) => l.startsWith('data:')); if (!line) continue;
        let ev; try { ev = JSON.parse(line.slice(5)); } catch { continue; }
        if (ev.type === 'content_block_start' && ev.content_block && ev.content_block.type === 'tool_use') blocks[ev.index] = { tool: ev.content_block.name, json: '' };
        else if (ev.type === 'content_block_delta' && ev.delta) {
          if (ev.delta.type === 'text_delta') send({ t: 'text', d: ev.delta.text.replace(/—/g, ', ') });
          else if (ev.delta.type === 'input_json_delta' && blocks[ev.index]) blocks[ev.index].json += ev.delta.partial_json;
        } else if (ev.type === 'content_block_stop' && blocks[ev.index]) {
          let input = {}; try { input = JSON.parse(blocks[ev.index].json || '{}'); } catch {}
          send({ t: 'action', tool: blocks[ev.index].tool, input }); delete blocks[ev.index];
        } else if (ev.type === 'error') send({ t: 'error', d: (ev.error && ev.error.message) || 'Claude error' });
      }
    }
    return;
  }
  throw lastErr || new Error('Claude is not available');
}

export async function onRequestPost({ request, env }) {
  if (!env.AI && !env.ANTHROPIC_API_KEY) return json({ error: 'Stoked AI is not switched on yet.' }, 503);
  let b;
  try { b = await body(request, 24000000); } catch { return json({ error: 'That file is too big. Try a smaller one.' }, 413); }
  const raw = (Array.isArray(b.messages) ? b.messages : []).slice(-20)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string');
  const history = raw.map((m, i) => {
    const text = m.content.slice(0, 4000) || 'See attached.';
    const files = i === raw.length - 1 && m.role === 'user' && Array.isArray(m.files) ? m.files.slice(0, 8) : [];
    if (!files.length || !env.ANTHROPIC_API_KEY) return { role: m.role, content: text + (files.length ? '\n(Attached: ' + files.map((f) => f.name).join(', ') + ')' : '') };
    const parts = [];
    for (const f of files) {
      if (f.kind === 'image' && /^image\/(jpeg|png|gif|webp)$/.test(f.media) && f.data) parts.push({ type: 'image', source: { type: 'base64', media_type: f.media, data: f.data } });
      else if (f.kind === 'pdf' && f.data) parts.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: f.data }, title: String(f.name || 'file.pdf').slice(0, 120) });
      else if (f.kind === 'text' && f.text) parts.push({ type: 'text', text: 'FILE ' + String(f.name || '').slice(0, 120) + ':\n' + String(f.text).slice(0, 60000) });
    }
    parts.push({ type: 'text', text });
    return { role: m.role, content: parts };
  });
  if (!history.length) return json({ error: 'Ask something first.' }, 400);
  const snap = 'LIVE SNAPSHOT (' + new Date().toISOString().slice(0, 16) + 'Z):\n' + String(b.context || '').slice(0, 60000);
  // Cached blocks: the fixed instructions (with tools) and the snapshot are reused between messages, so answers start faster.
  const system = [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }, { type: 'text', text: snap, cache_control: { type: 'ephemeral' } }];
  const systemText = SYSTEM + '\n\n' + snap;
  // Claude needs the conversation to start with the user.
  while (history.length && history[0].role !== 'user') history.shift();
  let lastErr;
  if (env.ANTHROPIC_API_KEY && history.length && b.stream) {
    const { readable, writable } = new TransformStream(); const w = writable.getWriter(); const enc = new TextEncoder();
    const send = (o) => w.write(enc.encode('data: ' + JSON.stringify(o) + '\n\n'));
    (async () => {
      try { await streamClaude(env, system, history, send); }
      catch (e) { send({ t: 'error', d: 'Stoked AI could not reach Claude. ' + String(e.message || '') }); }
      send({ t: 'done' }); w.close();
    })();
    return new Response(readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  }
  if (env.ANTHROPIC_API_KEY && history.length) {
    try {
      const { text, actions, model } = await askClaude(env, system, history);
      if (text || actions.length) return json({ reply: (text || 'Here is what I set up. Tap Yes to apply.').replace(/—/g, ', '), actions, model });
    } catch (e) { lastErr = e; }
    if (!env.AI) return json({ error: 'Stoked AI could not reach Claude. Check the API key and credits.', detail: String(lastErr?.message || '') }, 502);
  }
  const messages = [{ role: 'system', content: systemText }, ...history];
  for (const model of MODELS) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 900, temperature: 0.4 });
      const text = (r && (r.response || r.result?.response)) || '';
      if (text) return json({ reply: text.replace(/—/g, ', '), model });
    } catch (e) { lastErr = e; }
  }
  return json({ error: 'Stoked AI is busy or over today\'s free limit. Try again later.', detail: String(lastErr?.message || '') }, 502);
}
