import "server-only";
import { and, asc, eq, ne } from "drizzle-orm";
import { PHOTO_KINDS, type PhotoKind } from "@/lib/items";
import { db, photos } from "@/server/db";
import {
  MAX_PHOTOS_PER_SUBMIT,
  PhotoError,
  removePhotoFiles,
  type StoredPhoto,
  storePhoto,
} from "./storage";

export type PendingPhoto = StoredPhoto & { kind: PhotoKind };

/** Form field name for each photo kind, e.g. "photo_receipt". */
export const photoField = (kind: PhotoKind) => `photo_${kind}`;

/** Collects uploaded files from a form, keyed by kind. Ignores empty file inputs. */
export function photoFilesFromForm(formData: FormData): { kind: PhotoKind; file: File }[] {
  return PHOTO_KINDS.flatMap((kind) =>
    formData
      .getAll(photoField(kind))
      .filter((v): v is File => v instanceof File && v.size > 0)
      .map((file) => ({ kind, file })),
  );
}

/**
 * Processes and writes every uploaded photo. All-or-nothing: if one fails,
 * files already written for this submit are removed and a PhotoError is thrown.
 */
export async function storeUploadedPhotos(formData: FormData): Promise<PendingPhoto[]> {
  const uploads = photoFilesFromForm(formData);
  if (uploads.length > MAX_PHOTOS_PER_SUBMIT) {
    throw new PhotoError(`You can add up to ${MAX_PHOTOS_PER_SUBMIT} photos at a time.`);
  }
  const stored: PendingPhoto[] = [];
  try {
    for (const { kind, file } of uploads) {
      stored.push({ kind, ...(await storePhoto(file)) });
    }
  } catch (err) {
    await removePhotoFiles(stored);
    throw err;
  }
  return stored;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Inserts photo rows for an item (call inside the item's transaction).
 * If the item has no primary photo yet, the first new "item" photo (or the first photo) becomes primary.
 */
export function insertPhotoRows(tx: Tx, itemId: number, pending: PendingPhoto[]) {
  if (pending.length === 0) return;
  const hasPrimary = !!tx
    .select({ id: photos.id })
    .from(photos)
    .where(and(eq(photos.itemId, itemId), eq(photos.isPrimary, true)))
    .get();
  const primaryIndex = hasPrimary ? -1 : Math.max(0, pending.findIndex((p) => p.kind === "item"));
  tx.insert(photos)
    .values(pending.map((p, i) => ({ itemId, ...p, isPrimary: i === primaryIndex })))
    .run();
}

export function getPhoto(id: number) {
  return db.select().from(photos).where(eq(photos.id, id)).get();
}

export function listItemPhotos(itemId: number) {
  return db
    .select()
    .from(photos)
    .where(eq(photos.itemId, itemId))
    .orderBy(asc(photos.createdAt), asc(photos.id))
    .all();
}

/** Makes one photo the item's primary photo (and un-sets the others). */
export function setPrimary(photoId: number) {
  const photo = getPhoto(photoId);
  if (!photo) return null;
  db.transaction((tx) => {
    tx.update(photos).set({ isPrimary: false }).where(eq(photos.itemId, photo.itemId)).run();
    tx.update(photos).set({ isPrimary: true }).where(eq(photos.id, photoId)).run();
  });
  return photo;
}

/** Deletes a photo row and its files. If it was primary, promotes the next photo (item photos first). */
export async function removePhoto(photoId: number) {
  const photo = getPhoto(photoId);
  if (!photo) return null;
  db.transaction((tx) => {
    tx.delete(photos).where(eq(photos.id, photoId)).run();
    if (!photo.isPrimary) return;
    const rest = tx
      .select()
      .from(photos)
      .where(and(eq(photos.itemId, photo.itemId), ne(photos.id, photoId)))
      .orderBy(asc(photos.createdAt), asc(photos.id))
      .all();
    const next = rest.find((p) => p.kind === "item") ?? rest[0];
    if (next) tx.update(photos).set({ isPrimary: true }).where(eq(photos.id, next.id)).run();
  });
  await removePhotoFiles([photo]);
  return photo;
}
