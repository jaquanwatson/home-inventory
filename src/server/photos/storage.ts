import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Accepted upload types. The client converts everything (including iPhone HEIC) to JPEG before upload. */
export const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB per photo
export const MAX_PHOTOS_PER_SUBMIT = 20;
const MAX_INPUT_PIXELS = 150_000_000; // ~200MP phone sensors after client resize are far below this
export const ORIGINAL_MAX_EDGE = 2000;
export const THUMB_MAX_EDGE = 400;

export class PhotoError extends Error {}

export function photosDir() {
  return path.resolve(process.env.PHOTOS_DIR ?? "./data/photos");
}

/** Resolves a stored file name inside the photos directory, refusing anything that escapes it. */
export function resolvePhotoPath(fileName: string) {
  const dir = photosDir();
  const full = path.resolve(dir, fileName);
  if (path.dirname(full) !== dir) throw new PhotoError("Invalid photo path");
  return full;
}

export type StoredPhoto = { filePath: string; thumbPath: string };

/**
 * Validates an uploaded image and writes two JPEGs under a fresh UUID:
 * the "original" (auto-rotated, capped at 2000px) and a 400px thumbnail.
 *
 * Both are re-encoded with sharp, which drops all metadata by default, so EXIF
 * (including GPS location) never reaches disk. Orientation is applied to the pixels first.
 */
export async function storePhoto(file: File): Promise<StoredPhoto> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new PhotoError(
      file.type === "image/heic" || file.type === "image/heif"
        ? "HEIC photos must be converted to JPEG first. Try uploading again from the app."
        : "Only JPEG, PNG and WebP images are supported.",
    );
  }
  if (file.size === 0) throw new PhotoError("The photo is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new PhotoError("Each photo must be 15 MB or smaller.");

  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });

  // Check the actual bytes, not the browser-supplied MIME type.
  let format: string | undefined;
  try {
    format = (await image.metadata()).format;
  } catch {
    throw new PhotoError("That file isn't a readable image.");
  }
  if (!format || !ALLOWED_FORMATS.has(format)) {
    throw new PhotoError("Only JPEG, PNG and WebP images are supported.");
  }

  const id = randomUUID();
  const stored = { filePath: `${id}.jpg`, thumbPath: `${id}_thumb.jpg` };
  await fs.mkdir(photosDir(), { recursive: true });

  const oriented = image.rotate(); // apply EXIF orientation before metadata is dropped
  try {
    await oriented
      .clone()
      .resize({ width: ORIGINAL_MAX_EDGE, height: ORIGINAL_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(resolvePhotoPath(stored.filePath));
    await oriented
      .clone()
      .resize({ width: THUMB_MAX_EDGE, height: THUMB_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 75, mozjpeg: true })
      .toFile(resolvePhotoPath(stored.thumbPath));
  } catch (err) {
    await removePhotoFiles([stored]);
    if (err instanceof Error && /pixel limit/i.test(err.message)) {
      throw new PhotoError("That image is too large.");
    }
    throw new PhotoError("That image couldn't be processed.");
  }
  return stored;
}

/** Best-effort removal of stored files; missing files are ignored. */
export async function removePhotoFiles(photos: StoredPhoto[]) {
  await Promise.all(
    photos.flatMap((p) =>
      [p.filePath, p.thumbPath].map((name) =>
        fs.rm(resolvePhotoPath(name), { force: true }).catch(() => undefined),
      ),
    ),
  );
}
