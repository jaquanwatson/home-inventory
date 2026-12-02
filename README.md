# Home Inventory

A self-hosted app for cataloging everything in your home (clothes, shoes, electronics and more)
with photos, locations and values. Built for renter's insurance documentation and for knowing
what you own and where it is.

> Work in progress. Screenshots and deployment docs are coming.

## Stack

- Next.js (App Router) + TypeScript, with server actions for mutations
- SQLite via Drizzle ORM ([why](docs/adr/0001-sqlite-with-drizzle.md))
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

Data lives in `./data/` (git-ignored). Set `DATABASE_PATH` to use a different database file.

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
