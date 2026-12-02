// Plain connection factory, usable from Next.js and from CLI scripts (migrate, seed).
// App code should import `db` from "@/server/db" instead.
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export const DATABASE_PATH = process.env.DATABASE_PATH ?? "./data/inventory.db";

export function createDb(dbPath: string = DATABASE_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

export type Db = ReturnType<typeof createDb>;
