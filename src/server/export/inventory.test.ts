import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "export-test-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");
const { db, items, categories, locations, photos } = await import("@/server/db");
const { inventoryCsv, inventoryReadme, loadInventory, slugify, zipPhotoNames } = await import("./inventory");

beforeAll(() => {
  migrate(db, { migrationsFolder: "./drizzle" });
  const tools = db.insert(categories).values({ name: "Tools" }).returning().get().id;
  const garage = db.insert(locations).values({ name: "Garage" }).returning().get().id;
  const bin = db.insert(locations).values({ name: "Bin 3", parentId: garage }).returning().get().id;
  const office = db.insert(locations).values({ name: "Office" }).returning().get().id;
  const drill = db
    .insert(items)
    .values({ name: "Cordless drill", categoryId: tools, locationId: bin, serialNumber: "SN-1", purchasePrice: 14900, estValue: 10000, purchaseDate: "2024-03-01", notes: "=cmd|' /C calc'!A0" })
    .returning()
    .get().id;
  db.insert(items).values({ name: "Desk, standing", locationId: office, estValue: 40000, quantity: 2 }).run();
  db.insert(items).values({ name: "Loose cable", purchasePrice: 999 }).run();
  db.insert(items).values({ name: "Old phone", locationId: office, estValue: 5000, archivedAt: new Date() }).run();
  db.insert(photos)
    .values([
      { itemId: drill, kind: "item", filePath: "a.jpg", thumbPath: "a_t.jpg", isPrimary: true },
      { itemId: drill, kind: "receipt", filePath: "b.jpg", thumbPath: "b_t.jpg" },
      { itemId: drill, kind: "item", filePath: "c.jpg", thumbPath: "c_t.jpg" },
    ])
    .run();
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("slugify", () => {
  it("makes safe path fragments", () => {
    expect(slugify('Chef\'s Knife (8")')).toBe("chefs-knife-8");
    expect(slugify("Crème brûlée torch")).toBe("creme-brulee-torch");
    expect(slugify("../../etc/passwd")).toBe("etc-passwd");
    expect(slugify("💻")).toBe("item");
    expect(slugify("a".repeat(60))).toHaveLength(40);
  });
});

describe("zipPhotoNames", () => {
  it("numbers photos per kind inside a per-item folder", () => {
    expect(
      zipPhotoNames({ id: 7, name: "Drill" }, [
        { id: 1, kind: "item" },
        { id: 2, kind: "receipt" },
        { id: 3, kind: "item" },
      ]).map((p) => p.name),
    ).toEqual(["photos/7-drill/item-1.jpg", "photos/7-drill/receipt-1.jpg", "photos/7-drill/item-2.jpg"]);
  });
});

describe("loadInventory + inventoryCsv", () => {
  it("groups by location path, unassigned last, and excludes archived by default", () => {
    expect(loadInventory({ includeArchived: false }).map((i) => [i.locationLabel, i.name])).toEqual([
      ["Garage › Bin 3", "Cordless drill"],
      ["Office", "Desk, standing"],
      ["", "Loose cable"],
    ]);
    expect(loadInventory({ includeArchived: true })).toHaveLength(4);
  });

  it("writes one row per item with dollars, totals and photo files", () => {
    const lines = inventoryCsv(loadInventory({ includeArchived: false })).replace(/^﻿/, "").split("\r\n");
    expect(lines[0]).toMatch(/^ID,Name,Category,Location,/);
    expect(lines).toHaveLength(5); // header + 3 rows + trailing newline
    const drill = lines[1];
    expect(drill).toContain("Cordless drill,Tools,Garage › Bin 3");
    expect(drill).toContain("2024-03-01,149.00,100.00,100.00");
    expect(drill).toContain(",'=cmd|' /C calc'!A0,"); // formula neutralised
    expect(drill).toContain("Active");
    // cover photo first, then in the order added
    expect(drill).toContain("3,photos/1-cordless-drill/item-1.jpg; photos/1-cordless-drill/receipt-1.jpg; photos/1-cordless-drill/item-2.jpg");
    expect(lines[2]).toContain('"Desk, standing"');
    expect(lines[2]).toContain(",2,,,400.00,800.00,");
  });

  it("summarises the export in the README", () => {
    const readme = inventoryReadme(loadInventory({ includeArchived: true }), { includeArchived: true }, new Date("2026-12-06T12:00:00Z"));
    expect(readme).toContain("Items: 3 active, 1 archived");
    expect(readme).toContain("Total current value (active items): $909.99");
    expect(readme).toContain("Photos: 3");
  });
});
