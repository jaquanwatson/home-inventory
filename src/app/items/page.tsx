import Link from "next/link";
import { ItemFilters } from "@/components/item-filters";
import { ItemGrid } from "@/components/item-grid";
import { itemSearchHref, PAGE_SIZE, parseItemSearch } from "@/lib/item-search";
import { formatCents } from "@/lib/money";
import { listCategories, searchItems } from "@/server/items/queries";
import { listLocationOptions } from "@/server/locations/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Items" };

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = parseItemSearch(await searchParams);
  const { rows, hasMore, totals } = searchItems(search);
  const filtered = !!(search.q || search.locationId || search.categoryId);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Items</h1>
      <ItemFilters
        search={search}
        locations={listLocationOptions()}
        categories={listCategories().map((c) => ({ id: c.id, label: c.name }))}
      />

      <p className="text-sm text-slate-500" aria-live="polite">
        {totals.count.toLocaleString()} {totals.count === 1 ? "item" : "items"}
        {totals.quantity > totals.count && ` (${totals.quantity.toLocaleString()} pieces)`} ·{" "}
        <span className="font-medium text-foreground">{formatCents(totals.value)}</span>
        {filtered && (
          <>
            {" · "}
            <Link href={itemSearchHref({ archived: search.archived })} className="text-blue-600 hover:underline">
              Clear filters
            </Link>
          </>
        )}
      </p>

      {rows.length > 0 ? (
        <ItemGrid items={rows} />
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700">
          {filtered ? (
            "No items match."
          ) : search.archived ? (
            "No archived items."
          ) : (
            <>
              No items yet.{" "}
              <Link href="/items/new" className="text-blue-600 hover:underline">
                Add your first item
              </Link>
            </>
          )}
        </div>
      )}

      {hasMore && (
        <Link
          href={itemSearchHref({ ...search, limit: search.limit + PAGE_SIZE })}
          scroll={false}
          className="block rounded-lg border border-slate-300 py-2.5 text-center text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          Show more
        </Link>
      )}
    </div>
  );
}
