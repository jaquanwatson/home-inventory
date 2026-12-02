import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, isNull, type SQL, sql } from "drizzle-orm";
import { categories, db, items, locations, photos } from "@/server/db";
import { emptyTotals, itemTotalsSql, itemValueSql as valueSql, type Totals } from "@/server/db/expressions";
import { itemsFts, toFtsQuery } from "@/server/db/fts";
import { locationWithDescendants } from "@/server/locations/queries";
import type { ItemSearch } from "@/lib/item-search";

const listFields = {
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

export type ItemListRow = ReturnType<typeof searchItems>["rows"][number];

export type SearchResult = {
  rows: ItemListRow[];
  hasMore: boolean;
  totals: Totals;
};

const ORDER_BY: Record<ItemSearch["sort"], SQL[]> = {
  // bm25 is lower-is-better; weight name highest, notes lowest
  relevance: [sql`bm25(items_fts, 10.0, 4.0, 4.0, 4.0, 1.0)`, desc(items.createdAt)],
  newest: [desc(items.createdAt), desc(items.id)],
  value: [desc(valueSql), sql`${items.name} collate nocase`],
  name: [sql`${items.name} collate nocase`, asc(items.id)],
};

/** Search, filter and sort items for the list view, with totals for everything that matches. */
export function searchItems(search: ItemSearch) {
  const fts = toFtsQuery(search.q);
  const conditions: SQL[] = [search.archived ? isNotNull(items.archivedAt) : isNull(items.archivedAt)];
  if (search.categoryId) conditions.push(eq(items.categoryId, search.categoryId));
  if (search.locationId) {
    conditions.push(inArray(items.locationId, locationWithDescendants(search.locationId)));
  }
  if (fts) conditions.push(sql`items_fts MATCH ${fts}`);
  const where = and(...conditions);

  const filtered = <T extends Parameters<typeof db.select>[0] & object>(fields: T) => {
    const query = db.select(fields).from(items).$dynamic();
    return fts ? query.innerJoin(itemsFts, eq(itemsFts.rowid, items.id)) : query;
  };

  const sort = search.sort === "relevance" && !fts ? "newest" : search.sort;
  const rows = filtered(listFields)
    .leftJoin(categories, eq(items.categoryId, categories.id))
    .leftJoin(locations, eq(items.locationId, locations.id))
    .leftJoin(photos, and(eq(photos.itemId, items.id), eq(photos.isPrimary, true)))
    .where(where)
    .orderBy(...ORDER_BY[sort])
    .limit(search.limit + 1)
    .all();

  const totals = filtered(itemTotalsSql).where(where).get() ?? emptyTotals();

  return { rows: rows.slice(0, search.limit), hasMore: rows.length > search.limit, totals };
}

/** Most recently added active items, for the home page. */
export function listRecentItems(limit = 5) {
  return searchItems({ q: "", archived: false, sort: "newest", limit }).rows;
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

/** Totals across active (non-archived) items. */
export function getInventoryStats() {
  const row = db
    .select({
      itemCount: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${valueSql}), 0)`,
    })
    .from(items)
    .where(isNull(items.archivedAt))
    .get();
  return row ?? { itemCount: 0, totalValue: 0 };
}

export type CategoryTotal = Totals & { id: number | null; name: string };

/** Active item totals per category, highest value first. Uncategorized items are grouped as id null. */
export function totalsByCategory(): CategoryTotal[] {
  return db
    .select({ id: items.categoryId, name: sql<string>`coalesce(${categories.name}, 'Uncategorized')`, ...itemTotalsSql })
    .from(items)
    .leftJoin(categories, eq(items.categoryId, categories.id))
    .where(isNull(items.archivedAt))
    .groupBy(items.categoryId)
    .all()
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

export function listCategories() {
  return db.select().from(categories).orderBy(categories.name).all();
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
