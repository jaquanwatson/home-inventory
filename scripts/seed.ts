// Applies migrations and seeds the default categories (idempotent).
// `npm run db:seed -- --demo` also adds FAKE locations and items for development and screenshots.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { createDb } from "../src/server/db/connection";
import { categories, items, locations, photos } from "../src/server/db/schema";
import { setupDatabase } from "../src/server/db/setup";
import { DEFAULT_CATEGORIES } from "../src/lib/items";

const db = createDb();
const withDemo = process.argv.includes("--demo");

setupDatabase(db, "./drizzle");
console.log(`Categories: ${DEFAULT_CATEGORIES.join(", ")}`);

async function seedDemo() {
  const cat = Object.fromEntries(
    db.select().from(categories).all().map((c) => [c.name, c.id]),
  );
  const addLocation = (name: string, parentId: number | null = null) =>
    db.insert(locations).values({ name, parentId }).returning().get().id;

  const bedroom = addLocation("Bedroom");
  const closet = addLocation("Bedroom closet", bedroom);
  const office = addLocation("Office");
  const kitchen = addLocation("Kitchen");
  const garage = addLocation("Garage");
  const bin = addLocation("Bin 3", garage);

  const demoItems = db
    .insert(items)
    .values([
      { name: "Wool overcoat", categoryId: cat.Clothes, locationId: closet, brand: "Northfield", color: "Charcoal", size: "M", condition: "good", purchaseDate: "2023-11-04", purchasePrice: 24000, estValue: 18000 },
      { name: "Trail running shoes", categoryId: cat.Shoes, locationId: closet, brand: "Ridgeline", model: "TR-5", size: "10", condition: "fair", purchasePrice: 13000, estValue: 6000 },
      { name: "Laptop", categoryId: cat.Electronics, locationId: office, brand: "Acme", model: "Book Pro 14", serialNumber: "DEMO-0000-1234", condition: "good", purchaseDate: "2024-02-15", purchasePrice: 189900, estValue: 140000 },
      { name: "27\" monitor", categoryId: cat.Electronics, locationId: office, brand: "Acme", model: "View 27Q", serialNumber: "DEMO-0000-5678", condition: "good", purchasePrice: 32000, estValue: 25000 },
      { name: "Standing desk", categoryId: cat.Furniture, locationId: office, condition: "good", purchasePrice: 55000, estValue: 40000 },
      { name: "Chef's knife", categoryId: cat.Kitchen, locationId: kitchen, brand: "Steelworks", condition: "good", purchasePrice: 9000, estValue: 9000 },
      { name: "Dinner plates", categoryId: cat.Kitchen, locationId: kitchen, quantity: 8, condition: "good", estValue: 1200 },
      { name: "Cordless drill", categoryId: cat.Tools, locationId: bin, brand: "Torque", model: "D18", condition: "good", purchasePrice: 14900, estValue: 10000 },
    ])
    .returning({ id: items.id, name: items.name, categoryId: items.categoryId })
    .all();

  const catName = Object.fromEntries(Object.entries(cat).map(([name, id]) => [id, name]));
  for (const item of demoItems) await addDemoPhoto(item.id, item.name, catName[item.categoryId ?? -1] ?? "Other");
  console.log(`Demo locations, ${demoItems.length} items and placeholder photos added (fake data).`);
}

const DEMO_COLORS: Record<string, [string, string]> = {
  Clothes: ["#7c3aed", "#4c1d95"],
  Shoes: ["#db2777", "#831843"],
  Electronics: ["#2563eb", "#1e3a8a"],
  Furniture: ["#b45309", "#78350f"],
  Tools: ["#dc2626", "#7f1d1d"],
  Kitchen: ["#059669", "#064e3b"],
  Other: ["#475569", "#1e293b"],
};

const xmlEscape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** A labelled gradient placeholder so demo screenshots show the photo UI. Clearly not a real photo. */
async function addDemoPhoto(itemId: number, name: string, category: string) {
  const dir = path.resolve(process.env.PHOTOS_DIR ?? "./data/photos");
  fs.mkdirSync(dir, { recursive: true });
  const [from, to] = DEMO_COLORS[category] ?? DEMO_COLORS.Other;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
    <rect width="1200" height="1200" fill="url(#g)"/>
    <text x="600" y="620" font-family="Inter, DejaVu Sans, sans-serif" font-size="110" font-weight="600" fill="#fff" text-anchor="middle">${xmlEscape(name)}</text>
    <text x="600" y="720" font-family="Inter, DejaVu Sans, sans-serif" font-size="44" fill="#fff" fill-opacity="0.6" text-anchor="middle" letter-spacing="8">DEMO PHOTO</text>
  </svg>`;
  const id = randomUUID();
  const image = sharp(Buffer.from(svg));
  await image.clone().jpeg({ quality: 85 }).toFile(path.join(dir, `${id}.jpg`));
  await image.clone().resize(400, 400).jpeg({ quality: 75 }).toFile(path.join(dir, `${id}_thumb.jpg`));
  db.insert(photos)
    .values({ itemId, kind: "item", filePath: `${id}.jpg`, thumbPath: `${id}_thumb.jpg`, isPrimary: true })
    .run();
}

if (withDemo) {
  const existing = db.select({ id: items.id }).from(items).limit(1).all();
  if (existing.length > 0) {
    console.log("Items already exist; skipping demo data.");
  } else {
    void seedDemo();
  }
}
