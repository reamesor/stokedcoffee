# Stoked Coffee

The customer website and the admin POS, running free on Cloudflare.

- **Website:** `https://stokedcoffee.pages.dev`. Shows the next pop-up (date first, location the morning of, then gone), the live menu, the alerts list and Host us.
- **Admin:** `https://stokedcoffee.pages.dev/admin`. Register, queue, menu and recipe costs, inventory, expenses, pop-ups and website drop, report, alerts list, host requests. Only Nofah and Maerianne can open it.

## What's where

| Folder | What it is |
| --- | --- |
| `public/` | The website pages, images, and `public/admin/` (the POS) |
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

**Step 4. Lock the admin (Cloudflare Zero Trust, free up to 50 people)**

1. Cloudflare dashboard, then **Zero Trust**. Pick a team name (for example `stokedcoffee`) and the **Free** plan.
2. **Access, Applications, Add an application, Self-hosted.**
3. Application domain: `stokedcoffee.pages.dev`, path `admin`. Add a second destination: `stokedcoffee.pages.dev`, path `api/admin`.
4. Policy: **Allow**, Include, Emails: Maerianne's and Nofah's emails. Login method: **One-time PIN** (a code is emailed, no password).
5. Open the app's **Overview** and copy the **Application Audience (AUD) Tag**.
6. In `wrangler.toml` fill in `ACCESS_AUD`, `ACCESS_TEAM_DOMAIN` (for example `stokedcoffee.cloudflareaccess.com`) and add Nofah's email to `ADMIN_EMAILS`.

**Step 5. Connect GitHub so every push goes live**

Cloudflare dashboard, then **Workers & Pages, Create, Pages, Connect to Git**, pick `reamesor/stokedcoffee`.
Framework: **None**. Build command: leave empty. Output directory: `public`. Save and Deploy.

From then on, every push to `main` updates the site.

## Running it on your laptop

```
cp .dev.vars.example .dev.vars
npx wrangler d1 execute stoked-db --local --file=schema.sql
npx wrangler d1 execute stoked-db --local --file=seed.sql
npx wrangler pages dev
```

`.dev.vars` turns off the admin login on your laptop only. It is never uploaded.

## Using it at a pop-up

1. In **Pop-ups and website**, add the pop-up: date, hours, area hint, exact location and Maps link. Click **Show on website** and **Set as current**.
2. The website shows the date 48 hours before opening, the location at 7:00 AM that day, and "already gone" after closing. Tick **Beans are gone** to close early.
3. On the phone, open `/admin`, then Share, **Add to Home Screen**. It opens like an app.
4. If the signal drops, keep taking orders. They are kept on the phone and sync on their own when it's back.
