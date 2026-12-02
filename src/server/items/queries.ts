import "server-only";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { categories, db, items, locations, photos } from "@/server/db";

const itemWithNames = {
  id: items.id,
  name: items.name,
  brand: items.brand,
  model: items.model,
  quantity: items.quantity,
  estValue: items.estValue,
  purchasePrice: items.purchasePrice,
  archivedAt: items.archivedAt,
  createdAt: items.createdAt,
  categoryName: categories.name,
  locationName: locations.name,
  primaryPhotoId: photos.id,
};

export type ItemListRow = Awaited<ReturnType<typeof listItems>>[number];

export function listItems({ archived = false, limit }: { archived?: boolean; limit?: number } = {}) {
  const query = db
    .select(itemWithNames)
    .from(items)
    .leftJoin(categories, eq(items.categoryId, categories.id))
    .leftJoin(locations, eq(items.locationId, locations.id))
    .leftJoin(photos, and(eq(photos.itemId, items.id), eq(photos.isPrimary, true)))
    .where(archived ? isNotNull(items.archivedAt) : isNull(items.archivedAt))
    .orderBy(desc(items.createdAt), desc(items.id));
  return limit ? query.limit(limit).all() : query.all();
}

export function getItem(id: number) {
  return db.query.items.findFirst({
    where: eq(items.id, id),
    with: {
      category: true,
      location: true,
      // primary photo first, then in the order they were added
      photos: { orderBy: (p, { asc, desc }) => [desc(p.isPrimary), asc(p.createdAt), asc(p.id)] },
    },
  });
}

/** Totals across active (non-archived) items. Value uses est_value, falling back to purchase_price. */
export function getInventoryStats() {
  const row = db
    .select({
      itemCount: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(coalesce(${items.estValue}, ${items.purchasePrice}, 0) * ${items.quantity}), 0)`,
    })
    .from(items)
    .where(isNull(items.archivedAt))
    .get();
  return row ?? { itemCount: 0, totalValue: 0 };
}

export function listCategories() {
  return db.select().from(categories).orderBy(categories.name).all();
}

export type LocationOption = { id: number; label: string };

/** All locations as flat options with their full path, e.g. "Garage › Bin 3". */
export function listLocationOptions(): LocationOption[] {
  const all = db.select().from(locations).all();
  const byId = new Map(all.map((l) => [l.id, l]));
  const pathOf = (id: number, seen = new Set<number>()): string => {
    const loc = byId.get(id);
    if (!loc) return "";
    if (loc.parentId == null || seen.has(id)) return loc.name;
    seen.add(id);
    return `${pathOf(loc.parentId, seen)} › ${loc.name}`;
  };
  return all
    .map((l) => ({ id: l.id, label: pathOf(l.id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function categoryExists(id: number) {
  return !!db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).get();
}

export function locationExists(id: number) {
  return !!db.select({ id: locations.id }).from(locations).where(eq(locations.id, id)).get();
}

export function isArchived(id: number) {
  return !!db
    .select({ id: items.id })
    .from(items)
    .where(and(eq(items.id, id), isNotNull(items.archivedAt)))
    .get();
}
