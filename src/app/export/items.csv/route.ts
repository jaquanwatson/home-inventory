import { exportFileName, inventoryCsv, loadInventory } from "@/server/export/inventory";

export const dynamic = "force-dynamic";

// GET /export/items.csv[?archived=1] — spreadsheet of all items.
export function GET(request: Request) {
  const includeArchived = new URL(request.url).searchParams.get("archived") === "1";
  const csv = inventoryCsv(loadInventory({ includeArchived }));
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName("csv")}"`,
      "Cache-Control": "no-store",
    },
  });
}
