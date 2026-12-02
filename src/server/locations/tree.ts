// Pure tree building for locations (no database access), so it is easy to unit test.
import { emptyTotals, type Totals } from "@/server/db/expressions";

export type LocationRow = { id: number; name: string; parentId: number | null };

export type LocationNode = LocationRow & {
  depth: number;
  children: LocationNode[];
  /** Items directly in this location. */
  own: Totals;
  /** Items here plus everything nested inside. */
  total: Totals;
};

const add = (a: Totals, b: Totals): Totals => ({
  count: a.count + b.count,
  quantity: a.quantity + b.quantity,
  value: a.value + b.value,
});

/**
 * Builds the room > container > bin tree with own and rolled-up totals.
 * Locations whose parent is missing (or that sit in a cycle) are treated as roots so nothing disappears.
 */
export function buildLocationTree(rows: LocationRow[], totalsById: Map<number, Totals>): LocationNode[] {
  const nodes = new Map<number, LocationNode>(
    rows.map((r) => [r.id, { ...r, depth: 0, children: [], own: totalsById.get(r.id) ?? emptyTotals(), total: emptyTotals() }]),
  );

  const isInCycle = (id: number) => {
    const seen = new Set<number>();
    for (let cur = nodes.get(id); cur?.parentId != null; cur = nodes.get(cur.parentId)) {
      if (seen.has(cur.id)) return true;
      seen.add(cur.id);
    }
    return false;
  };

  const roots: LocationNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId != null ? nodes.get(node.parentId) : undefined;
    if (parent && !isInCycle(node.id)) parent.children.push(node);
    else roots.push(node);
  }

  const byName = (a: LocationNode, b: LocationNode) => a.name.localeCompare(b.name, undefined, { numeric: true });
  const finish = (node: LocationNode, depth: number): Totals => {
    node.depth = depth;
    node.children.sort(byName);
    node.total = node.children.reduce((sum, c) => add(sum, finish(c, depth + 1)), node.own);
    return node.total;
  };
  roots.sort(byName).forEach((r) => finish(r, 0));
  return roots;
}

/** Depth-first list of the tree, for rendering and for select options. */
export function flattenTree(roots: LocationNode[]): LocationNode[] {
  return roots.flatMap((r) => [r, ...flattenTree(r.children)]);
}

/** Ids of a node and all its descendants. */
export function subtreeIds(node: LocationNode): number[] {
  return [node.id, ...node.children.flatMap(subtreeIds)];
}
