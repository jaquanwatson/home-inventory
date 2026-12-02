import "server-only";
import { eq, isNull } from "drizzle-orm";
import { db, items, type Location, locations } from "@/server/db";
import { emptyTotals, itemTotalsSql, type Totals } from "@/server/db/expressions";
import { buildLocationTree } from "./tree";

export type LocationOption = { id: number; label: string };

/** Loads every location once and answers tree questions (paths, descendants) in memory. */
function loadTree() {
  const all = db.select().from(locations).all();
  const byId = new Map(all.map((l) => [l.id, l]));
  const children = new Map<number, Location[]>();
  for (const l of all) {
    if (l.parentId != null) children.set(l.parentId, [...(children.get(l.parentId) ?? []), l]);
  }

  const path = (id: number): Location[] => {
    const out: Location[] = [];
    const seen = new Set<number>(); // guards against a corrupted parent cycle
    for (let cur = byId.get(id); cur && !seen.has(cur.id); cur = cur.parentId != null ? byId.get(cur.parentId) : undefined) {
      seen.add(cur.id);
      out.unshift(cur);
    }
    return out;
  };

  const descendants = (id: number): number[] => {
    const out: number[] = [];
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      if (out.includes(cur)) continue;
      out.push(cur);
      for (const c of children.get(cur) ?? []) stack.push(c.id);
    }
    return out;
  };

  return { all, byId, path, descendants };
}

export const formatLocationPath = (path: { name: string }[]) => path.map((l) => l.name).join(" › ");

/** All locations as flat options with their full path, e.g. "Garage › Bin 3", sorted by path. */
export function listLocationOptions(): LocationOption[] {
  const tree = loadTree();
  return tree.all
    .map((l) => ({ id: l.id, label: formatLocationPath(tree.path(l.id)) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** The location and its ancestors, outermost first (room, closet, bin). */
export function getLocationPath(id: number): Location[] {
  return loadTree().path(id);
}

/** The location's id plus the ids of everything nested inside it. */
export function locationWithDescendants(id: number): number[] {
  return loadTree().descendants(id);
}

/** The full location tree with item totals (active items only), plus totals for unassigned items. */
export function getLocationTree() {
  const rows = db
    .select({ id: locations.id, name: locations.name, parentId: locations.parentId })
    .from(locations)
    .all();
  const stats = db
    .select({ locationId: items.locationId, ...itemTotalsSql })
    .from(items)
    .where(isNull(items.archivedAt))
    .groupBy(items.locationId)
    .all();
  const totalsById = new Map<number, Totals>();
  let unassigned = emptyTotals();
  for (const { locationId, ...t } of stats) {
    if (locationId == null) unassigned = t;
    else totalsById.set(locationId, t);
  }
  return { roots: buildLocationTree(rows, totalsById), unassigned };
}

export function getLocation(id: number) {
  return db.select().from(locations).where(eq(locations.id, id)).get();
}

export function hasChildLocations(id: number) {
  return !!db.select({ id: locations.id }).from(locations).where(eq(locations.parentId, id)).get();
}
