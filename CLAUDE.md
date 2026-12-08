# Stoked Coffee: website + admin POS

@AGENTS.md

## What this is
- Customer website (Next.js, static export) in `app/` and `components/`. Its design rules are in AGENTS.md. Keep the design; change content and features.
- Admin POS at `/admin` in `public/admin/index.html` (one file: HTML, CSS, JS). Used daily by Nofah on her iPhone, so phone first, 44px touch targets.
- API in `functions/api/` (Cloudflare Pages Functions), database Cloudflare D1 `stoked-db` (tables in `schema.sql`), shared code in `lib/`.
- Stoked AI advisor: `functions/api/admin/agent.js` (Cloudflare Workers AI, free tier, read-only advice).
- Hosting: Cloudflare Pages, reamesor@gmail.com account (never the Woods Group Cloudflare). Live at https://stokedcoffee.pages.dev

## How to work here
- Before editing: `git pull` (changes also come from the claude.ai chat).
- After a change: `npm run build`, test, then commit and push to `main`. GitHub Actions deploys to Cloudflare automatically (`.github/workflows/deploy.yml`). Manual fallback: `npm run deploy`.
- Live data changes (menu, recipes, ingredients): add a new SQL file in `db/updates/` and push. GitHub Actions runs it on the live D1 database once (`.github/workflows/db.yml`). Write it so running twice is harmless.
- New tables: add to `schema.sql` and also as a file in `db/updates/`.
- New admin data collection: add it to `COLLECTIONS` in `lib/shared.js` and to `COL` in the admin.
- Local test: `cp .dev.vars.example .dev.vars`, then `npx wrangler pages dev` (login is off locally).

## Brand
- Orange is the official logo orange `#db804a`. Cream paper `#f2eee3` with grain, ink `#111`. Fonts: Archivo and Bagel Fat One (in `public/fonts`).
- No em dashes in any copy. No numbered bullets or dot separators in designs. Plain solid backgrounds, no grids.

## Business facts
- Owners: Nofah (co-founder, operations, head of brew) and Maerianne (co-founder, creative director, partnerships). Profit split 50/50. Krit is the artist.
- Payments: Cash, BPI, GCash. Oat milk is Oatside (swap +₱40).
- Each pop-up has its own agreement (per cup, % of sales, flat fee, free cups, other). Sonnet Music: free spot, ₱20 per cup to the organizer.
- Never show a pop-up's exact location on the website before its reveal time.
