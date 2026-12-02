import { formatCents } from "@/lib/money";
import { getInventoryStats } from "@/server/items/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Export" };

const button =
  "block rounded-lg px-4 py-3 text-center font-medium";

export default async function ExportPage({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  const includeArchived = (await searchParams).archived === "1";
  const stats = getInventoryStats();
  const qs = includeArchived ? "?archived=1" : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Export</h1>
        <p className="mt-1 text-sm text-slate-500">
          Everything you need for an insurance claim: a spreadsheet of every item and all of its photos.
          Currently {stats.itemCount.toLocaleString()} items worth {formatCents(stats.totalValue)}.
        </p>
      </div>

      <form className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="archived" value="1" defaultChecked={includeArchived} className="size-4" />
          Include archived items (sold, donated or thrown out)
        </label>
        <button type="submit" className="mt-2 text-sm text-blue-600 hover:underline">
          Update
        </button>
      </form>

      <div className="space-y-3">
        <a href={`/export/inventory.zip${qs}`} className={`${button} bg-blue-600 text-white hover:bg-blue-700`} download>
          Download everything (.zip)
          <span className="block text-xs font-normal opacity-80">Spreadsheet, photos and a summary</span>
        </a>
        <a
          href={`/export/items.csv${qs}`}
          className={`${button} border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800`}
          download
        >
          Spreadsheet only (.csv)
        </a>
      </div>

      <p className="text-xs text-slate-500">
        Items are grouped by location. Prices are in US dollars, and each row lists the photo files that belong to it.
        Exports contain serial numbers, so store them somewhere private.
      </p>
    </div>
  );
}
