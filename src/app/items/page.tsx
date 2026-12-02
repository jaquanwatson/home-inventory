import Link from "next/link";
import { ItemList } from "@/components/item-list";
import { listItems } from "@/server/items/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Items" };

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const archived = (await searchParams).archived === "1";
  const rows = listItems({ archived });

  const tab = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">Items</h1>
        <Link href="/items" className={tab(!archived)}>
          Active
        </Link>
        <Link href="/items?archived=1" className={tab(archived)}>
          Archived
        </Link>
      </div>
      <ItemList items={rows} empty={archived ? "No archived items." : "No items yet."} />
    </div>
  );
}
