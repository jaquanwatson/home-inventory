// Integration tests: run the real migrations (including the FTS5 triggers) against a temp SQLite file.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ItemSearch } from "@/lib/item-search";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "items-test-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");

// Imported after DATABASE_PATH is set so the shared connection uses the temp database.
const { db, items, categories, locations } = await import("@/server/db");
const { searchItems, totalsByCategory } = await import("./queries");
const { getLocationTree } = await import("@/server/locations/queries");

const ids: Record<string, number> = {};
const base: ItemSearch = { q: "", archived: false, sort: "newest", limit: 60 };
const names = (s: Partial<ItemSearch>) => searchItems({ ...base, ...s }).rows.map((r) => r.name);

beforeAll(() => {
  migrate(db, { migrationsFolder: "./drizzle" });
  const cat = (name: string) => db.insert(categories).values({ name }).returning().get().id;
  const loc = (name: string, parentId: number | null = null) =>
    db.insert(locations).values({ name, parentId }).returning().get().id;
  const electronics = cat("Electronics");
  const tools = cat("Tools");
  const garage = loc("Garage");
  const bin = loc("Bin 3", garage);
  const office = loc("Office");
  const add = (name: string, extra: Partial<typeof items.$inferInsert>, createdAt: number) => {
    ids[name] = db
      .insert(items)
      .values({ name, createdAt: new Date(createdAt * 1000), ...extra })
      .returning()
      .get().id;
  };
  add("Noise cancelling headphones", { brand: "Sony", model: "WH-1000XM5", serialNumber: "SN-4471-AB", categoryId: electronics, locationId: office, estValue: 30000 }, 1);
  add("Cordless drill", { brand: "Torque", categoryId: tools, locationId: bin, estValue: 10000, notes: "Bought with two batteries" }, 2);
  add("Socket set", { categoryId: tools, locationId: garage, purchasePrice: 5000, quantity: 3 }, 3);
  add("Old phone", { categoryId: electronics, locationId: office, estValue: 99999, archivedAt: new Date() }, 4);
});

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("searchItems", () => {
  it("lists active items newest first with totals", () => {
    const r = searchItems(base);
    expect(r.rows.map((x) => x.name)).toEqual(["Socket set", "Cordless drill", "Noise cancelling headphones"]);
    expect(r.totals).toEqual({ count: 3, quantity: 5, value: 30000 + 10000 + 5000 * 3 });
    expect(r.hasMore).toBe(false);
  });

  it("finds by name prefix, brand, model, serial and notes", () => {
    expect(names({ q: "head" })).toEqual(["Noise cancelling headphones"]);
    expect(names({ q: "sony" })).toEqual(["Noise cancelling headphones"]);
    expect(names({ q: "wh-1000" })).toEqual(["Noise cancelling headphones"]);
    expect(names({ q: "4471" })).toEqual(["Noise cancelling headphones"]);
    expect(names({ q: "batteries" })).toEqual(["Cordless drill"]);
  });

  it("requires every word to match", () => {
    expect(names({ q: "cordless torque" })).toEqual(["Cordless drill"]);
    expect(names({ q: "cordless sony" })).toEqual([]);
  });

  it("ranks name matches above notes matches", () => {
    const id = db.insert(items).values({ name: "Battery charger", createdAt: new Date(0) }).returning().get().id;
    expect(names({ q: "batter", sort: "relevance" })).toEqual(["Battery charger", "Cordless drill"]);
    db.delete(items).where(eq(items.id, id)).run();
  });

  it("keeps the index in sync on update and delete", () => {
    db.update(items).set({ name: "Impact driver" }).where(eq(items.id, ids["Cordless drill"])).run();
    expect(names({ q: "cordless" })).toEqual([]);
    expect(names({ q: "impact" })).toEqual(["Impact driver"]);
    db.update(items).set({ name: "Cordless drill" }).where(eq(items.id, ids["Cordless drill"])).run();

    const tmp = db.insert(items).values({ name: "Temporary widget" }).returning().get().id;
    expect(names({ q: "widget" })).toEqual(["Temporary widget"]);
    db.delete(items).where(eq(items.id, tmp)).run();
    expect(names({ q: "widget" })).toEqual([]);
  });

  it("filters by room including nested containers", () => {
    const garage = db.select().from(locations).where(eq(locations.name, "Garage")).get()!.id;
    const bin = db.select().from(locations).where(eq(locations.name, "Bin 3")).get()!.id;
    expect(names({ locationId: garage }).sort()).toEqual(["Cordless drill", "Socket set"]);
    expect(names({ locationId: bin })).toEqual(["Cordless drill"]);
  });

  it("filters by category and archived state", () => {
    const electronics = db.select().from(categories).where(eq(categories.name, "Electronics")).get()!.id;
    expect(names({ categoryId: electronics })).toEqual(["Noise cancelling headphones"]);
    expect(names({ archived: true })).toEqual(["Old phone"]);
  });

  it("sorts by value and by name", () => {
    expect(names({ sort: "value" })).toEqual(["Noise cancelling headphones", "Socket set", "Cordless drill"]);
    expect(names({ sort: "name" })).toEqual(["Cordless drill", "Noise cancelling headphones", "Socket set"]);
  });

  it("pages results", () => {
    const r = searchItems({ ...base, limit: 2 });
    expect(r.rows).toHaveLength(2);
    expect(r.hasMore).toBe(true);
    expect(r.totals.count).toBe(3);
  });

  it("treats punctuation-only searches as no search", () => {
    expect(names({ q: '"*' })).toHaveLength(3);
  });
});

describe("totals", () => {
  it("totals active items by category, highest value first", () => {
    expect(totalsByCategory().map((c) => [c.name, c.count, c.value])).toEqual([
      ["Electronics", 1, 30000],
      ["Tools", 2, 25000],
    ]);
  });

  it("groups items with no category as Uncategorized", () => {
    const id = db.insert(items).values({ name: "Mystery box", estValue: 100 }).returning().get().id;
    expect(totalsByCategory().at(-1)).toMatchObject({ id: null, name: "Uncategorized", count: 1, value: 100 });
    const { unassigned } = getLocationTree();
    expect(unassigned).toEqual({ count: 1, quantity: 1, value: 100 });
    db.delete(items).where(eq(items.id, id)).run();
  });

  it("rolls location totals up the tree, ignoring archived items", () => {
    const { roots } = getLocationTree();
    const byName = Object.fromEntries(roots.map((r) => [r.name, r.total]));
    expect(byName.Garage).toEqual({ count: 2, quantity: 4, value: 25000 });
    expect(byName.Office).toEqual({ count: 1, quantity: 1, value: 30000 }); // archived phone excluded
  });
});
