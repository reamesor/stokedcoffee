# Stoked Coffee

The customer website and the admin POS, running free on Cloudflare.

- **Website:** `https://stokedcoffee.pages.dev`. Shows the next pop-up (date first, location the morning of, then gone), the live menu, the alerts list and Host us.
- **Admin:** `https://stokedcoffee.pages.dev/admin`. Register, queue, menu and recipe costs, inventory, expenses, pop-ups and website drop, report, alerts list, host requests. Locked with a shared admin password.

## What's where

| Folder | What it is |
| --- | --- |
| `app/`, `components/` | The customer website (Next.js, exported as static pages) |
| `public/` | Images, fonts, and `public/admin/` (the POS) |
| `functions/api/` | The API: `public` (menu and drop), `signup`, `host`, and `admin/*` (locked) |
| `lib/shared.js` | Helpers the API shares |
| `schema.sql` | Database tables |
| `seed.sql` | Starter menu, sample ingredient costs and the first pop-up |
| `wrangler.toml` | Cloudflare settings |

## One-time setup (about 15 minutes, all free)

Run these in the VS Code terminal, inside this repo folder.

**Step 1. Log in to Cloudflare**

```
npx wrangler login
```

**Step 2. Make the database**

```
npx wrangler d1 create stoked-db
```

It prints a `database_id`. Paste it into `wrangler.toml` where it says `PASTE_DATABASE_ID_HERE`.

**Step 3. Create the tables and load the menu**

```
npx wrangler d1 execute stoked-db --remote --file=schema.sql
npx wrangler d1 execute stoked-db --remote --file=seed.sql
```

**Step 4. Set the admin password**

```
npx wrangler pages secret put ADMIN_PASSWORD --project-name stokedcoffee
```

Type a long password (it stays hidden as you type) and press Enter. Share it with Nofah only. To change it later, run the same command again; everyone gets logged out.

**Step 5. Connect GitHub so every push goes live**

Cloudflare dashboard, then **Workers & Pages, Create, Pages, Connect to Git**, pick `reamesor/stokedcoffee`.
Framework: **None**. Build command: `npm run build`. Output directory: `out`. Save and Deploy.

From then on, every push to `main` updates the site.

## Running it on your laptop

```
cp .dev.vars.example .dev.vars
npx wrangler d1 execute stoked-db --local --file=schema.sql
npx wrangler d1 execute stoked-db --local --file=seed.sql
npm ci && npm run build
npx wrangler pages dev
```

`.dev.vars` turns off the admin login on your laptop only. It is never uploaded.

## Using it at a pop-up

1. In **Pop-ups and website**, add the pop-up: date, hours, area hint, exact location and Maps link. Click **Show on website** and **Set as current**.
2. The website shows the date 48 hours before opening, the location at 7:00 AM that day, and "already gone" after closing. Tick **Beans are gone** to close early.
3. On the phone, open `/admin`, then Share, **Add to Home Screen**. It opens like an app.
4. If the signal drops, keep taking orders. They are kept on the phone and sync on their own when it's back.
