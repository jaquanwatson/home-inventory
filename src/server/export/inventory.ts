import "server-only";
import { isNull } from "drizzle-orm";
import { itemValueCents } from "@/lib/items";
import { formatCents } from "@/lib/money";
import { db, items, type Photo } from "@/server/db";
import { listLocationOptions } from "@/server/locations/queries";
import { centsToDecimal, type CsvValue, toCsv } from "./csv";

export type ExportOptions = { includeArchived: boolean };

/** Safe folder/file name fragment from user text: "Chef's Knife (8\")" -> "chefs-knife-8". */
export function slugify(text: string, maxLength = 40): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/, "");
  return slug || "item";
}

/** Where each photo goes inside the zip: photos/<id>-<slug>/<kind>-<n>.jpg (numbered per kind). */
export function zipPhotoNames(item: { id: number; name: string }, photos: Pick<Photo, "id" | "kind">[]) {
  const folder = `photos/${item.id}-${slugify(item.name)}`;
  const perKind = new Map<string, number>();
  return photos.map((p) => {
    const n = (perKind.get(p.kind) ?? 0) + 1;
    perKind.set(p.kind, n);
    return { photoId: p.id, name: `${folder}/${p.kind}-${n}.jpg` };
  });
}

const HEADER = [
  "ID", "Name", "Category", "Location", "Brand", "Model", "Serial number", "Color", "Size", "Condition",
  "Quantity", "Purchase date", "Purchase price (each)", "Current value (each)", "Total value",
  "Notes", "Status", "Archived on", "Added", "Updated", "Photo count", "Photo files",
];

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

/** Loads everything an export needs: items with category, location path and photos, grouped by location. */
export function loadInventory({ includeArchived }: ExportOptions) {
  const locationLabels = new Map(listLocationOptions().map((l) => [l.id, l.label]));
  const rows = db.query.items.findMany({
    where: includeArchived ? undefined : isNull(items.archivedAt),
    with: {
      category: true,
      photos: { orderBy: (p, { asc, desc }) => [desc(p.isPrimary), asc(p.createdAt), asc(p.id)] },
    },
  }).sync();

  const withLocation = rows.map((item) => ({
    ...item,
    locationLabel: item.locationId != null ? (locationLabels.get(item.locationId) ?? "") : "",
    photoFiles: zipPhotoNames(item, item.photos),
  }));
  // Group by room for an insurer reading the spreadsheet; unassigned items last.
  return withLocation.sort(
    (a, b) =>
      Number(!a.locationLabel) - Number(!b.locationLabel) ||
      a.locationLabel.localeCompare(b.locationLabel) ||
      a.name.localeCompare(b.name) ||
      a.id - b.id,
  );
}

export type InventoryItem = ReturnType<typeof loadInventory>[number];

export function inventoryCsv(inventory: InventoryItem[]): string {
  const rows: CsvValue[][] = inventory.map((i) => [
    i.id,
    i.name,
    i.category?.name,
    i.locationLabel,
    i.brand,
    i.model,
    i.serialNumber,
    i.color,
    i.size,
    i.condition,
    i.quantity,
    i.purchaseDate,
    centsToDecimal(i.purchasePrice),
    centsToDecimal(i.estValue),
    centsToDecimal(itemValueCents(i)),
    i.notes,
    i.archivedAt ? "Archived" : "Active",
    isoDate(i.archivedAt),
    isoDate(i.createdAt),
    isoDate(i.updatedAt),
    i.photos.length,
    i.photoFiles.map((f) => f.name).join("; "),
  ]);
  return toCsv(HEADER, rows);
}

/** Plain-text cover sheet for the zip. */
export function inventoryReadme(inventory: InventoryItem[], options: ExportOptions, generatedAt = new Date()) {
  const active = inventory.filter((i) => !i.archivedAt);
  const total = active.reduce((sum, i) => sum + itemValueCents(i), 0);
  const photos = inventory.reduce((n, i) => n + i.photos.length, 0);
  return [
    "Home Inventory export",
    `Generated: ${generatedAt.toISOString()}`,
    "",
    `Items: ${active.length}${options.includeArchived ? ` active, ${inventory.length - active.length} archived` : ""}`,
    `Pieces: ${active.reduce((n, i) => n + i.quantity, 0)}`,
    `Total current value (active items): ${formatCents(total)}`,
    `Photos: ${photos}`,
    "",
    "items.csv lists every item, grouped by location. Values are in US dollars.",
    "\"Total value\" is the current value (or purchase price if no current value) times quantity.",
    "Each item's photos are in photos/<id>-<name>/, named item-N, receipt-N and label-N",
    "(label photos show serial or model stickers). The \"Photo files\" column links rows to photos.",
    "",
  ].join("\r\n");
}

export function exportFileName(ext: "csv" | "zip", date = new Date()) {
  return `home-inventory-${date.toISOString().slice(0, 10)}.${ext}`;
}
