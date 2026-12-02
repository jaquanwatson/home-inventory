import Link from "next/link";
import { itemValueCents, photoUrl } from "@/lib/items";
import { formatCents } from "@/lib/money";
import type { ItemListRow } from "@/server/items/queries";

export function ItemList({ items, empty }: { items: ItemListRow[]; empty: React.ReactNode }) {
  if (items.length === 0) {
    return <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700">{empty}</div>;
  }
  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={`/items/${item.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
            <div className="size-12 shrink-0 overflow-hidden rounded-md bg-slate-200 dark:bg-slate-800">
              {item.primaryPhotoId != null && (
                // eslint-disable-next-line @next/next/no-img-element -- served by our own route
                <img src={photoUrl(item.primaryPhotoId, "thumb")} alt="" loading="lazy" className="size-full object-cover" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {item.name}
                {item.quantity > 1 && <span className="ml-1 text-slate-500">×{item.quantity}</span>}
              </p>
              <p className="truncate text-sm text-slate-500">
                {[item.categoryName, item.locationName, item.brand].filter(Boolean).join(" · ") || "Uncategorized"}
              </p>
            </div>
            <span className="shrink-0 text-sm tabular-nums">{formatCents(itemValueCents(item))}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
