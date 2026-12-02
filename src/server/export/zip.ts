import "server-only";
import fs from "node:fs";
import { Readable } from "node:stream";
import { ZipArchive, type ZipEntryData } from "archiver";
import { resolvePhotoPath } from "@/server/photos/storage";
import { type ExportOptions, inventoryCsv, inventoryReadme, loadInventory } from "./inventory";

/**
 * Streams a zip with README.txt, items.csv and every photo. Built on the fly, so memory use stays
 * flat however many photos there are. Photos are stored, not compressed (JPEGs don't shrink).
 */
export function inventoryZipStream(options: ExportOptions, signal?: AbortSignal): ReadableStream<Uint8Array> {
  const inventory = loadInventory(options);
  const archive = new ZipArchive({ zlib: { level: 6 } });

  archive.append(inventoryReadme(inventory, options), { name: "README.txt" });
  archive.append(inventoryCsv(inventory), { name: "items.csv" });

  const missing: string[] = [];
  for (const item of inventory) {
    item.photos.forEach((photo, i) => {
      const path = resolvePhotoPath(photo.filePath);
      const name = item.photoFiles[i].name;
      const entry: ZipEntryData = { name, store: true };
      if (fs.existsSync(path)) archive.file(path, entry);
      else missing.push(name);
    });
  }
  if (missing.length > 0) {
    archive.append(`These photos are in the database but their files were not found:\r\n${missing.join("\r\n")}\r\n`, {
      name: "MISSING-PHOTOS.txt",
    });
  }

  signal?.addEventListener("abort", () => archive.abort(), { once: true });
  void archive.finalize().catch(() => archive.destroy());
  return Readable.toWeb(archive) as ReadableStream<Uint8Array>;
}
