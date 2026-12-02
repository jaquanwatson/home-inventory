// Query-only model of the FTS5 virtual table created in drizzle/0001_items_fts.sql.
// Kept out of schema.ts so drizzle-kit never tries to create or drop it.
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const itemsFts = sqliteTable("items_fts", {
  rowid: integer("rowid").notNull(),
  name: text("name"),
  brand: text("brand"),
  model: text("model"),
  serialNumber: text("serial_number"),
  notes: text("notes"),
});

/**
 * Turns free text into a safe FTS5 query: every word must match, as a prefix.
 * `sony wh-1000` -> `"sony"* "wh"* "1000"*`. Returns null when there is nothing to search for.
 * Quoting each token means FTS5 operators (AND, NEAR, column filters, ^) typed by the user are inert.
 */
export function toFtsQuery(input: string): string | null {
  const tokens = input
    .normalize("NFKC")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 12);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"*`).join(" ");
}
