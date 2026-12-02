import { exportFileName } from "@/server/export/inventory";
import { inventoryZipStream } from "@/server/export/zip";

export const dynamic = "force-dynamic";

// GET /export/inventory.zip[?archived=1] — README, CSV and all photos, streamed.
export function GET(request: Request) {
  const includeArchived = new URL(request.url).searchParams.get("archived") === "1";
  return new Response(inventoryZipStream({ includeArchived }, request.signal), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${exportFileName("zip")}"`,
      "Cache-Control": "no-store",
    },
  });
}
