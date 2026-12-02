// Brings a database up to date: applies pending migrations and makes sure default categories exist.
// Runs on server start (src/instrumentation.ts) and from `npm run db:setup`. No "server-only" import
// because CLI scripts use it too.
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { DEFAULT_CATEGORIES } from "../../lib/items";
import type { Db } from "./connection";
import { categories } from "./schema";

export function setupDatabase(db: Db, migrationsFolder = path.join(process.cwd(), "drizzle")) {
  migrate(db, { migrationsFolder });
  db.insert(categories)
    .values(DEFAULT_CATEGORIES.map((name) => ({ name })))
    .onConflictDoNothing()
    .run();
}
