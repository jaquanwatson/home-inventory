import { sql } from "drizzle-orm";
import { items } from "./schema";

/** Line value of an item in cents: current value, falling back to purchase price, times quantity. */
export const itemValueSql = sql<number>`coalesce(${items.estValue}, ${items.purchasePrice}, 0) * ${items.quantity}`;

/** Aggregate totals over a set of items: rows, pieces and value in cents. */
export const itemTotalsSql = {
  count: sql<number>`count(*)`,
  quantity: sql<number>`coalesce(sum(${items.quantity}), 0)`,
  value: sql<number>`coalesce(sum(${itemValueSql}), 0)`,
};

export type Totals = { count: number; quantity: number; value: number };
export const emptyTotals = (): Totals => ({ count: 0, quantity: 0, value: 0 });
