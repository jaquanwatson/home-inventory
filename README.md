# Home Inventory

A self-hosted app for cataloging everything in your home (clothes, shoes, electronics and more)
with photos, locations and values. Built for renter's insurance documentation and for knowing
what you own and where it is.

Add an item from your phone in a few seconds (take a photo, type a name, save), find anything by
search, room or category, see what each room is worth, and export everything for an insurance claim.
It runs on a machine at home and is reachable only over [Tailscale](https://tailscale.com).

| Add from your phone | Find anything | Item details | Value by room |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/add-item.png" width="200" alt="Add item screen with a big Take photo button"> | <img src="docs/screenshots/items.png" width="200" alt="Item grid with search, filters and totals"> | <img src="docs/screenshots/item-detail.png" width="200" alt="Item detail with photo, serial number and values"> | <img src="docs/screenshots/home.png" width="200" alt="Home screen with total value by room and category"> |

<sub>Screenshots use the fake demo data from `npm run db:seed -- --demo`.</sub>

## Features

- **Camera-first adding:** photos are resized on the phone, then the server strips all EXIF
  (including GPS) and makes thumbnails. Extra receipt and serial-label photos. "Save & add another"
  remembers the room.
- **Search** across name, brand, model, serial number and notes (SQLite FTS5), with filters for
  room, category and archived items, and sorting by best match, newest, value or name.
- **Locations as a tree** (room > closet > bin), with item counts and value rolled up.
- **Totals** by room and by category on the home screen.
- **Insurance export:** a zip with a CSV of every item, all photos and a summary.
- **Installable PWA** for the phone's home screen, with an offline notice.
- **Private by design:** password sign-in, Tailscale-only access, nightly backups.

## Stack

- Next.js (App Router) + TypeScript, with server actions for mutations
- SQLite via Drizzle ORM ([why](docs/adr/0001-sqlite-with-drizzle.md))
- Photos on local disk, processed with sharp ([why](docs/adr/0002-photos-on-local-disk.md))
- Tailwind CSS, mobile-first
- Zod validation, Vitest unit tests
- Docker Compose + Tailscale for deployment ([why](docs/adr/0003-private-access-over-tailscale.md))

## Development

Requires Node.js 22+.

```bash
npm install
npm run db:setup          # apply migrations and seed default categories
npm run db:seed -- --demo # optional: fake demo items with placeholder photos
npm run dev
```

Open http://localhost:3000. Without `APP_PASSWORD`, development runs with sign-in off (a banner says so).
To try sign-in locally, put `APP_PASSWORD=...` in `.env.local`.

Data lives in `./data/` (git-ignored). Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_PASSWORD` | none | Sign-in password, 8+ characters. Required in production |
| `SESSION_SECRET` | random in dev | Signs session cookies, 32+ characters. Required in production |
| `DATABASE_PATH` | `./data/inventory.db` | SQLite database file |
| `PHOTOS_DIR` | `./data/photos` | Where photos and thumbnails are stored |

## Deploying at home

You need a machine that stays on (a mini PC, NAS or old laptop) with Docker, a free
[Tailscale](https://tailscale.com) account, and the Tailscale app on your phone.

1. In the [Tailscale admin console](https://login.tailscale.com/admin/dns), enable **MagicDNS**
   and **HTTPS certificates**, then [create an auth key](https://login.tailscale.com/admin/settings/keys).
2. On the server:

   ```bash
   git clone https://github.com/jaquanwatson/home-inventory.git
   cd home-inventory
   cp .env.example .env     # then fill in APP_PASSWORD, SESSION_SECRET (openssl rand -hex 32), TS_AUTHKEY, TZ, BACKUP_DIR
   mkdir -p data && sudo chown 1000:1000 data   # the app runs as uid 1000
   docker compose up -d --build
   ```

3. Open `https://inventory.<your-tailnet>.ts.net` on your phone (the first load takes a few
   seconds while the certificate is issued), sign in, and use **Add to Home Screen**.

Updating: `git pull && docker compose up -d --build`. Database migrations run automatically on start.

**Already running Tailscale on the server itself?** Skip the `tailscale` container: in
`compose.yaml`, remove `network_mode` from `app` and give it `ports: ["127.0.0.1:3000:3000"]`
plus `HOSTNAME: 0.0.0.0`, then run `tailscale serve --bg 3000` on the host.

### Backups

The `backup` container snapshots `data/` every night (03:30 in `TZ` by default) into `BACKUP_DIR`:

- the database via SQLite's online backup API, then `PRAGMA integrity_check`
- photos with `rsync --link-dest`, so unchanged photos are hard links and each snapshot is complete
  but only new photos use space
- snapshots older than `KEEP_DAYS` (30) are deleted; `latest` points to the newest

Put `BACKUP_DIR` on a different disk or a NAS, not the drive that holds `data/`. For an off-site
copy, sync `BACKUP_DIR` somewhere else too (for example with `rclone`).

Run a backup now with `docker compose exec backup backup.sh`. To restore:

```bash
docker compose stop app
cp /path/to/backups/latest/inventory.db data/inventory.db
rm -f data/inventory.db-wal data/inventory.db-shm
rsync -a --delete /path/to/backups/latest/photos/ data/photos/
sudo chown -R 1000:1000 data
docker compose start app
```

### Security model

- **Network:** reachable only on your tailnet over HTTPS; no host ports, and Tailscale Funnel is off.
- **Sign-in:** one password from `APP_PASSWORD`, compared in constant time, with 10 failed attempts
  per 15 minutes per client. Sessions are HMAC-signed, HttpOnly, SameSite=Lax cookies (Secure over
  HTTPS) lasting 30 days. Changing `APP_PASSWORD` signs out every device. Without a valid
  password and secret, production refuses all access.
- **Everything is behind sign-in:** pages, photos, exports and server actions. Only the login page,
  `/healthz` and the files needed to install the app are public.
- **Input:** Zod validation on every form; uploads limited by type, size and decoded format; photo
  file names are UUIDs; CSV exports escape spreadsheet formulas.
- **Privacy:** `data/`, `.env` and backups are git-ignored. The service worker never caches pages or photos.

## Photos

Adding an item starts with the camera. Each item can have item, receipt and label (serial/model sticker) photos.

1. The phone resizes each photo to at most 2000px and re-encodes it as JPEG before upload (~10 MB → under 1 MB).
2. The server checks type, size and the real image format, then uses sharp to write a 2000px copy and a 400px
   thumbnail under random UUID names. All EXIF metadata, including GPS location, is removed.
3. Photos are served by database id at `/photos/<id>` (`?size=thumb` for the thumbnail).

"Save & add another" keeps the last-used location, so cataloging a whole room is quick.

## Finding things

The item list is a thumbnail grid with live search, filters and sorting. All of it lives in the URL,
so any view can be bookmarked and the Back button works.

- **Search** uses SQLite FTS5 over name, brand, model, serial number and notes. Every word must
  match as a prefix (`son wh` finds "Sony WH-1000XM5"), and results rank name matches highest.
  The index is kept in sync by triggers (`drizzle/0001_items_fts.sql`).
- **Filters:** room or container (a room includes the closets and bins inside it), category,
  and active vs archived.
- **Sort:** best match, newest, highest value, or name.
- The total count and value of the matching items appear above the results.

## Locations and totals

Locations form a tree: room > closet > shelf or bin, as deep as you like. The Locations page shows
the item count and value of each one, including everything nested inside it, and lets you add,
rename, move and delete locations. Deleting a location never deletes items; they just lose their
location. The home page breaks total value down by room and by category.

## Export for an insurance claim

The Export page (linked from home) downloads:

- **Everything (.zip):** `README.txt` (a summary with totals), `items.csv`, and every photo in
  `photos/<id>-<name>/item-1.jpg`, `receipt-1.jpg`, `label-1.jpg`. The zip is streamed, so it
  works with thousands of photos.
- **Spreadsheet only (.csv):** one row per item, grouped by location, prices in dollars, with
  the photo files for each row. It opens cleanly in Excel, Numbers and Google Sheets. Text that
  would run as a spreadsheet formula is escaped.

Archived items can be included. Exports contain serial numbers, so keep them somewhere private.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm run db:generate` | Generate a migration after changing `src/server/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed default categories (`-- --demo` adds fake data) |
| `npm run db:studio` | Browse the database with Drizzle Studio |
| `npm run icons` | Regenerate app icons from `scripts/icon.svg` |

## Project layout

```
drizzle/            SQL migrations (committed)
docker/backup/      Nightly backup container
docs/adr/           Architecture decision records
docs/screenshots/   README screenshots (demo data)
public/             Icons, service worker, offline page
scripts/            migrate, seed and icon CLIs
src/app/            routes and pages ((app)/ holds the signed-in pages)
src/components/     UI components
src/lib/            shared helpers (money, item constants)
src/server/         server-only code: database, queries, server actions, validation
```

## Conventions

- Money is stored as integer cents.
- Items are soft-deleted (archived) first and can only be permanently deleted once archived.
- Real inventory data, photos and serial numbers never get committed; `data/` is git-ignored.
