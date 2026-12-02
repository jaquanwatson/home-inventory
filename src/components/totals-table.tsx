import Link from "next/link";
import { formatCents } from "@/lib/money";

export type TotalsRow = { key: string; label: string; href?: string; count: number; value: number };

/** Compact "where the value is" table: name, item count, value and share of the total. */
export function TotalsTable({ title, rows, total }: { title: string; rows: TotalsRow[]; total: number }) {
  if (rows.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900">
        <thead className="sr-only">
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Items</th>
            <th scope="col">Value</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="px-3 py-2 text-left font-medium">
                {r.href ? (
                  <Link href={r.href} className="hover:underline">
                    {r.label}
                  </Link>
                ) : (
                  <span className="text-slate-500">{r.label}</span>
                )}
              </th>
              <td className="px-2 py-2 text-right text-slate-500 tabular-nums">{r.count}</td>
              <td className="px-2 py-2 text-right tabular-nums">{formatCents(r.value)}</td>
              <td className="w-14 px-3 py-2 text-right text-slate-500 tabular-nums">
                {total > 0 ? `${Math.round((r.value / total) * 100)}%` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
