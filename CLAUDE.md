# Home Inventory — Project Spec

Self-hosted app for cataloging everything in my home (clothes, shoes, electronics, etc.) with photos.
Main use: renter's insurance documentation, plus knowing what I own and where it is.
Also a portfolio project, so code quality, README, and docs matter.

## Goals (v1)
- Add an item from my phone in under 30 seconds: take photo -> fill a few fields -> save
- Find any item fast by search, room, or category
- See total value by room and category
- Export everything (CSV + photos) for an insurance claim

## Non-goals (v1)
- Multi-user / sharing
- Public internet exposure
- Barcode lookups or price scraping

## Stack
- **Next.js (App Router) + TypeScript**, single app, server actions for mutations
- **SQLite** via **Drizzle ORM** (file at `./data/inventory.db`)
- **Photos** on local disk at `./data/photos/`, thumbnails generated with `sharp`
- **Tailwind CSS**, mobile-first
- **PWA** (manifest + service worker) so it installs to my phone's home screen
- **Docker Compose** for deployment on my home machine; reached from my phone over **Tailscale** (never port-forwarded)

## Data model

```
locations
  id            integer pk
  name          text not null          -- "Bedroom", "Office closet", "Bin 3"
  parent_id     integer null -> locations.id   -- room > closet > bin
  created_at    timestamp

categories
  id            integer pk
  name          text not null unique   -- Clothes, Shoes, Electronics, Furniture, Tools, Kitchen, Other

items
  id              integer pk
  name            text not null
  category_id     integer -> categories.id
  location_id     integer -> locations.id
  brand           text
  model           text
  serial_number   text
  color           text
  size            text                 -- clothes/shoes
  condition       text                 -- new | good | fair | poor
  quantity        integer default 1
  purchase_date   date
  purchase_price  integer              -- cents
  est_value       integer              -- cents, current replacement value
  notes           text
  archived_at     timestamp null       -- sold/donated/trashed; soft delete
  created_at      timestamp
  updated_at      timestamp

photos
  id            integer pk
  item_id       integer -> items.id (cascade delete)
  kind          text                   -- item | receipt | label (serial/model sticker)
  file_path     text not null
  thumb_path    text not null
  is_primary    boolean default false
  created_at    timestamp
```

Store money as integer cents. Index `items(name)`, `items(category_id)`, `items(location_id)`.
Use SQLite FTS5 on name/brand/model/serial/notes for search.

## Screens
1. **Home**: total item count and value, quick "Add item" button, recent items
2. **Add/Edit item**: camera capture first (`<input type="file" accept="image/*" capture="environment">`),
   then form. Extra photo buttons for receipt and label. Remember last-used location so batch-adding one room is fast.
3. **Item list**: grid of thumbnails, search bar, filters (room, category, archived), sort (newest, value, name)
4. **Item detail**: photo carousel, all fields, edit/archive
5. **Locations**: manage room > container tree, item counts and value per location
6. **Export**: CSV of all items + zip of photos

## Photo handling
- Resize on the client before upload (max 2000px long edge, JPEG ~0.8) to keep phone uploads fast
- Server: save original, generate 400px thumbnail with `sharp`, strip EXIF GPS data
- Filenames are UUIDs; never use user input in paths

## Security & privacy (this repo is public)
- `data/` is in `.gitignore`: real items, photos, and serial numbers never get committed
- Seed script with fake demo data for screenshots and the README
- Simple single-user auth (password from env var, hashed session cookie) even though it's only on Tailscale
- Validate all input with Zod; limit upload size and MIME types
- Nightly backup of `data/` (cron or a sidecar container) to a second location

## Build plan
**Saturday AM**: scaffold Next.js + Tailwind + Drizzle, schema + migrations, seed categories, basic item CRUD
**Saturday PM**: photo upload pipeline (client resize, sharp thumbnails, EXIF strip), add-item flow on phone
**Saturday eve**: list view with search (FTS5), filters, sorting; item detail page
**Sunday AM**: locations tree, value totals, CSV + photo zip export
**Sunday PM**: auth, PWA manifest, Dockerfile + compose, Tailscale access, backups, README with screenshots

## Stretch ideas
- Claude vision API: photo -> suggested name, category, brand, and serial number read off labels
- QR code labels for bins/boxes that open that location's item list
- Printable insurance report (PDF) grouped by room with photos and values
- Warranty expiration tracking for electronics

## Conventions
- Small commits with clear messages; one feature per branch
- Write ADRs in `docs/adr/` for key decisions (SQLite vs Postgres, local disk vs S3, Tailscale vs public)
- Keep components small; server-only code in `src/server/`
