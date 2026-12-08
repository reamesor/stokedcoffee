// Live data from the Stoked admin (Cloudflare): menu prices and sold-out, and the next drop.
export type LiveItem = { name: string; cat: string; price: number; desc: string; soldOut: boolean; sort: number };
export type Drop = {
  phase: "soon" | "brewing" | "teased" | "revealed" | "live" | "vanished";
  name?: string; area?: string; date?: string; start?: string; end?: string;
  location?: string; map?: string; teaseAt?: number; revealAt?: number; startAt?: number; endAt?: number;
};
export type Live = { now: number; menu: LiveItem[]; drop: Drop; swaps?: { name: string; price: number }[] };

export async function fetchLive(): Promise<Live | null> {
  try { const r = await fetch("/api/public", { headers: { accept: "application/json" } }); return r.ok ? await r.json() : null; }
  catch { return null; }
}
export const peso = (n: number) => "₱" + Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 });
export const dayLabel = (date: string) => new Date(date + "T12:00:00+08:00").toLocaleDateString("en-PH", { timeZone: "Asia/Manila", weekday: "long", month: "long", day: "numeric" });
export const timeLabel = (t?: string) => { const [h, m] = String(t || "00:00").split(":").map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-PH", { hour: "numeric", minute: m ? "2-digit" : undefined }); };
export function countdown(ms: number) { const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s % 60}s`; }
// Match an admin menu item to one of the site's drink photos.
export function photoFor(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes("midnight")) return "midnight";
  for (const id of ["cortado", "cappuccino", "americano", "espresso", "latte"]) if (n.includes(id)) return id;
  return null;
}
