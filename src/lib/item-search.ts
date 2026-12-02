// Item list URL state (search, filters, sort). Shared by the server page and the client filter bar.
import { z } from "zod";

export const SORTS = ["relevance", "newest", "value", "name"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 60;

const optionalId = z
  .string()
  .regex(/^[1-9]\d{0,15}$/)
  .transform(Number)
  .optional()
  .catch(undefined);

/** URL search params for the item list. Anything invalid falls back to a default instead of erroring. */
const itemSearchSchema = z.object({
  q: z.string().trim().max(200).optional().catch(undefined),
  location: optionalId,
  category: optionalId,
  archived: z
    .literal("1")
    .optional()
    .catch(undefined)
    .transform((v) => v === "1"),
  sort: z.enum(SORTS).optional().catch(undefined),
  limit: z.coerce.number().int().min(PAGE_SIZE).max(2000).optional().catch(undefined),
});

export type ItemSearch = {
  q: string;
  locationId?: number;
  categoryId?: number;
  archived: boolean;
  sort: Sort;
  limit: number;
};

type RawParams = Record<string, string | string[] | undefined>;

export function parseItemSearch(params: RawParams): ItemSearch {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const raw = Object.fromEntries(Object.keys(itemSearchSchema.shape).map((k) => [k, first(params[k])]));
  const p = itemSearchSchema.parse(raw);
  const q = p.q ?? "";
  // Relevance only makes sense with a search term; otherwise default to newest.
  const sort = p.sort === "relevance" && !q ? "newest" : (p.sort ?? (q ? "relevance" : "newest"));
  return {
    q,
    locationId: p.location,
    categoryId: p.category,
    archived: p.archived,
    sort,
    limit: p.limit ?? PAGE_SIZE,
  };
}

/** Builds an /items URL from a search, leaving defaults out so URLs stay short and shareable. */
export function itemSearchHref(search: Partial<ItemSearch>): string {
  const params = new URLSearchParams();
  if (search.q) params.set("q", search.q);
  if (search.locationId) params.set("location", String(search.locationId));
  if (search.categoryId) params.set("category", String(search.categoryId));
  if (search.archived) params.set("archived", "1");
  const defaultSort = search.q ? "relevance" : "newest";
  if (search.sort && search.sort !== defaultSort) params.set("sort", search.sort);
  if (search.limit && search.limit > PAGE_SIZE) params.set("limit", String(search.limit));
  const qs = params.toString();
  return qs ? `/items?${qs}` : "/items";
}
