# Home Inventory

A self-hosted app for cataloging everything in your home (clothes, shoes, electronics and more)
with photos, locations and values. Built for renter's insurance documentation and for knowing
what you own and where it is.

> Work in progress. Screenshots and deployment docs are coming.

## Stack

- Next.js (App Router) + TypeScript, with server actions for mutations
- SQLite via Drizzle ORM ([why](docs/adr/0001-sqlite-with-drizzle.md))
- Photos on local disk, processed with sharp ([why](docs/adr/0002-photos-on-local-disk.md))
- Tailwind CSS, mobile-first
- Zod validation, Vitest unit tests

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run db:setup          # apply migrations and seed default categories
npm run db:seed -- --demo # optional: add fake demo items
npm run dev
```

Open http://localhost:3000.

Data lives in `./data/` (git-ignored). Optional environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | `./data/inventory.db` | SQLite database file |
| `PHOTOS_DIR` | `./data/photos` | Where photos and thumbnails are stored |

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

## Project layout

```
drizzle/            SQL migrations (committed)
docs/adr/           Architecture decision records
scripts/            migrate and seed CLIs
src/app/            routes and pages
src/components/     UI components
src/lib/            shared helpers (money, item constants)
src/server/         server-only code: database, queries, server actions, validation
```

## Conventions

- Money is stored as integer cents.
- Items are soft-deleted (archived) first and can only be permanently deleted once archived.
- Real inventory data, photos and serial numbers never get committed; `data/` is git-ignored.
