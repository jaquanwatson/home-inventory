import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteItemButton } from "@/components/delete-item-button";
import { PhotoCarousel } from "@/components/photo-carousel";
import { itemSearchHref } from "@/lib/item-search";
import { itemValueCents } from "@/lib/items";
import { formatCents } from "@/lib/money";
import { archiveItem, unarchiveItem } from "@/server/items/actions";
import { getItem } from "@/server/items/queries";
import { getLocationPath } from "@/server/locations/queries";
import { parseIdParam } from "./parse-id";

export const dynamic = "force-dynamic";

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseIdParam((await params).id);
  const item = id ? await getItem(id) : undefined;
  if (!item) notFound();

  const locationPath = item.locationId != null ? getLocationPath(item.locationId) : [];
  const link = "text-blue-600 hover:underline";
  const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

  const rows: [string, React.ReactNode][] = [
    [
      "Category",
      item.category && (
        <Link href={itemSearchHref({ categoryId: item.category.id })} className={link}>
          {item.category.name}
        </Link>
      ),
    ],
    [
      "Location",
      locationPath.length > 0 && (
        <span>
          {locationPath.map((l, i) => (
            <span key={l.id}>
              {i > 0 && <span className="text-slate-400"> › </span>}
              <Link href={itemSearchHref({ locationId: l.id })} className={link}>
                {l.name}
              </Link>
            </span>
          ))}
        </span>
      ),
    ],
    ["Brand", item.brand],
    ["Model", item.model],
    ["Serial number", item.serialNumber && <span className="font-mono">{item.serialNumber}</span>],
    ["Color", item.color],
    ["Size", item.size],
    ["Condition", item.condition && item.condition[0].toUpperCase() + item.condition.slice(1)],
    ["Quantity", item.quantity],
    ["Purchase date", item.purchaseDate && dateFmt.format(new Date(`${item.purchaseDate}T00:00:00`))],
    ["Purchase price", item.purchasePrice != null && `${formatCents(item.purchasePrice)}${item.quantity > 1 ? " each" : ""}`],
    ["Current value", item.estValue != null && `${formatCents(item.estValue)}${item.quantity > 1 ? " each" : ""}`],
    ["Added", dateFmt.format(item.createdAt)],
    ...(item.updatedAt.getTime() - item.createdAt.getTime() > 60_000
      ? ([["Updated", dateFmt.format(item.updatedAt)]] as [string, React.ReactNode][])
      : []),
  ];

  return (
    <article className="space-y-5">
      <Link href={item.archivedAt ? "/items?archived=1" : "/items"} className="inline-block text-sm text-blue-600 hover:underline">
        ← All items
      </Link>

      {item.archivedAt && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          Archived on {dateFmt.format(item.archivedAt)}
        </p>
      )}

      <PhotoCarousel photos={item.photos} alt={item.name} />

      <header>
        <h1 className="text-2xl font-semibold">{item.name}</h1>
        <p className="mt-1 text-slate-500">Total value {formatCents(itemValueCents(item))}</p>
      </header>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
        {rows
          .filter(([, value]) => value != null && value !== "" && value !== false)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-slate-500">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>

      {item.notes && (
        <section>
          <h2 className="text-sm font-medium text-slate-500">Notes</h2>
          <p className="mt-1 whitespace-pre-wrap">{item.notes}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/items/${item.id}/edit`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Edit
        </Link>
        {item.archivedAt ? (
          <>
            <form action={unarchiveItem.bind(null, item.id)}>
              <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
                Restore
              </button>
            </form>
            <DeleteItemButton id={item.id} name={item.name} />
          </>
        ) : (
          <form action={archiveItem.bind(null, item.id)}>
            <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
              Archive (sold / donated / trashed)
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
