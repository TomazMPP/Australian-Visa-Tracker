# Australian Visa Tracker

Current and historical processing times for Australian visas, in a format the
official website does not offer: full history per visa stream, category
comparisons and a searchable directory of 70 subclasses.

Live at [australianvisatracker.com](https://australianvisatracker.com).
Unofficial; not affiliated with the Australian Government.

## How it works

- A daily scraper (`scripts/scrape.mjs`, run by cron at 04:47 server time)
  pulls the published processing times for every tracked subclass from the
  Department of Home Affairs "Global Visa Processing Times" API and appends
  them to a local SQLite database (`data/visa-tracker.db`).
- A Next.js app renders everything server-side straight from that database.
  No external database, no separate API service.
- History goes back to June 2025: the data collected by the previous
  Supabase-based version of this project was exported and migrated
  (`data/legacy-export/`, `scripts/seed-legacy.mjs`).

## Stack

- **App**: Next.js 15 (App Router, React Server Components), TypeScript,
  Tailwind CSS v4, Recharts for charts
- **Database**: SQLite via better-sqlite3, schema in `db/schema.sql`
- **Hosting**: self-hosted on a VPS behind nginx, managed by pm2
  (`ecosystem.config.js`), scraping scheduled with cron

## Pages

- `/` searchable directory, category overview, key figures
- `/categories/{slug}` latest 50%/90% times for every visa stream in a category
- `/visa/{code}` quartile tiles, stream tabs and the full history chart for
  one subclass (legacy `/visa/{code}/stream/{id}` URLs still resolve)
- `/analytics` cross-category trends, comparison and wait distribution

## Development

```bash
pnpm install
pnpm db:seed     # create the SQLite db from the committed legacy export
pnpm scrape      # append today's measurements from Home Affairs
pnpm dev         # http://localhost:3050
```

## Deployment notes

```bash
pnpm build
pm2 start ecosystem.config.js && pm2 save
# cron (daily):
# 47 4 * * * /usr/bin/node <repo>/scripts/scrape.mjs >> <repo>/logs/scrape.log 2>&1
```

nginx proxies the domain to port 3050; TLS via `certbot --nginx`. The apex
domain is canonical (www currently has no DNS record; if one is added, expand
the certificate with `certbot --nginx --expand -d australianvisatracker.com
-d www.australianvisatracker.com`).

## Data honesty

Home Affairs currently publishes figures for roughly 48 of the 70 tracked
subclasses. Visas that stopped being published keep their last known
measurement and are clearly marked as stale in the UI. Percentiles mean
"X% of applications were processed within N days"; individual applications
can take more or less time.
