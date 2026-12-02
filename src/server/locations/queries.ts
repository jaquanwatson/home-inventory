import "server-only";
import { db, type Location, locations } from "@/server/db";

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
