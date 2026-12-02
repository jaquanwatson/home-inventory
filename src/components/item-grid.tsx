import Link from "next/link";
import { itemValueCents, photoUrl } from "@/lib/items";
import { formatCents } from "@/lib/money";
import type { ItemListRow } from "@/server/items/queries";

/** Thumbnail grid for the item list: 2 columns on phones, more on wider screens. */
export function ItemGrid({ items }: { items: ItemListRow[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/items/${item.id}`}
            className="group block overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="relative aspect-square bg-slate-100 dark:bg-slate-800">
              {item.primaryPhotoId != null ? (
                // eslint-disable-next-line @next/next/no-img-element -- served by our own route
                <img
                  src={photoUrl(item.primaryPhotoId, "thumb")}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-3xl font-semibold text-slate-300 dark:text-slate-600">
                  {item.name.trim()[0]?.toUpperCase()}
                </span>
              )}
              {item.quantity > 1 && (
                <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">
                  ×{item.quantity}
                </span>
              )}
            </div>
            <div className="space-y-0.5 p-2">
              <p className="line-clamp-2 text-sm font-medium leading-snug group-hover:underline">{item.name}</p>
              <p className="truncate text-xs text-slate-500">{item.locationName ?? item.categoryName ?? " "}</p>
              <p className="text-sm tabular-nums">{formatCents(itemValueCents(item))}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
