// Seeds the default categories (idempotent).
// `npm run db:seed -- --demo` also adds FAKE locations and items for development and screenshots.
import { createDb } from "../src/server/db/connection";
import { categories, items, locations } from "../src/server/db/schema";
import { DEFAULT_CATEGORIES } from "../src/lib/items";

const db = createDb();
const withDemo = process.argv.includes("--demo");

db.insert(categories)
  .values(DEFAULT_CATEGORIES.map((name) => ({ name })))
  .onConflictDoNothing()
  .run();
console.log(`Categories: ${DEFAULT_CATEGORIES.join(", ")}`);

if (withDemo) {
  const existing = db.select({ id: items.id }).from(items).limit(1).all();
  if (existing.length > 0) {
    console.log("Items already exist; skipping demo data.");
  } else {
    seedDemo();
  }
}

function seedDemo() {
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

  db.insert(items)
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
    .run();
  console.log("Demo locations and items added (fake data).");
}
