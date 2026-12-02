import Link from "next/link";
import { ItemList } from "@/components/item-list";
import { formatCents } from "@/lib/money";
import { getInventoryStats, listRecentItems } from "@/server/items/queries";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const stats = getInventoryStats();
  const recent = listRecentItems(5);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-3">
        <Stat label="Items" value={stats.itemCount.toLocaleString()} />
        <Stat label="Total value" value={formatCents(stats.totalValue)} />
      </section>

      <Link
        href="/items/new"
        className="block rounded-lg bg-blue-600 px-4 py-3 text-center font-medium text-white hover:bg-blue-700"
      >
        + Add item
      </Link>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Recently added</h2>
          <Link href="/items" className="text-sm text-blue-600 hover:underline">
            See all
          </Link>
        </div>
        <ItemList items={recent} empty="Nothing here yet. Add your first item." />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
