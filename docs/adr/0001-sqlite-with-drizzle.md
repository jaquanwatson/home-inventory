# 1. SQLite with Drizzle ORM

- Status: Accepted
- Date: 2026-12-02

## Context

Home Inventory is a single-user, self-hosted app running on one home machine. Expected data is
a few thousand items at most. The database must be easy to back up, has no ops budget, and the
code should be readable as a portfolio piece.

Options considered: SQLite, PostgreSQL (separate container), and a hosted database.

## Decision

Use **SQLite** (file at `./data/inventory.db`, via `better-sqlite3`) with **Drizzle ORM** and
`drizzle-kit` SQL migrations committed under `drizzle/`.

- WAL mode is on, and `foreign_keys = ON` is set per connection.
- Money is stored as integer cents; timestamps as Unix seconds.
- Full-text search will use SQLite FTS5 rather than an external search service.

## Consequences

- No database server to run, secure or upgrade. A backup is a copy of the `data/` directory
  (use `sqlite3 .backup` or stop writes for a consistent copy).
- Single writer is fine for one user, but this would not scale to many concurrent writers.
- Drizzle keeps queries typed and close to SQL; migrations are plain SQL files that are easy to review.
- Moving to PostgreSQL later would mean rewriting migrations and the FTS5 search, but the Drizzle query layer would mostly carry over.
