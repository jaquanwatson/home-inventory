"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LAST_LOCATION_COOKIE } from "@/lib/items";
import { db, items, photos } from "@/server/db";
import { insertPhotoRows, type PendingPhoto, storeUploadedPhotos } from "@/server/photos/service";
import { PhotoError, removePhotoFiles } from "@/server/photos/storage";
import { categoryExists, isArchived, locationExists } from "./queries";
import { type FieldErrors, ITEM_FIELDS, type ItemInput, parseItemForm } from "./validation";

export type ItemFormState = {
  errors?: FieldErrors & { photos?: string[] };
  message?: string;
  /** Echo of the submitted values so the form keeps them after a failed submit. */
  values?: Record<string, string>;
};

function echoValues(formData: FormData) {
  return Object.fromEntries(
    ITEM_FIELDS.map((f) => {
      const v = formData.get(f);
      return [f, typeof v === "string" ? v : ""];
    }),
  );
}

const FIX_FIELDS = "Please fix the highlighted fields.";

/** Validates the form and checks references; returns either data or a form state with errors. */
function validate(formData: FormData): { data: ItemInput } | { state: ItemFormState } {
  const parsed = parseItemForm(formData);
  const values = echoValues(formData);
  if (!parsed.success) {
    return { state: { errors: parsed.errors, message: FIX_FIELDS, values } };
  }
  const errors: FieldErrors = {};
  if (parsed.data.categoryId != null && !categoryExists(parsed.data.categoryId)) {
    errors.categoryId = ["Category not found"];
  }
  if (parsed.data.locationId != null && !locationExists(parsed.data.locationId)) {
    errors.locationId = ["Location not found"];
  }
  if (Object.keys(errors).length > 0) {
    return { state: { errors, message: FIX_FIELDS, values } };
  }
  return { data: parsed.data };
}

/** Writes uploaded photos to disk, or returns a form state describing why they were rejected. */
async function storePhotos(
  formData: FormData,
): Promise<{ stored: PendingPhoto[] } | { state: ItemFormState }> {
  try {
    return { stored: await storeUploadedPhotos(formData) };
  } catch (err) {
    if (!(err instanceof PhotoError)) throw err;
    return {
      state: { errors: { photos: [err.message] }, message: err.message, values: echoValues(formData) },
    };
  }
}

function revalidateItem(id?: number) {
  revalidatePath("/");
  revalidatePath("/items");
  if (id != null) {
    revalidatePath(`/items/${id}`);
    revalidatePath(`/items/${id}/edit`);
  }
}

async function rememberLocation(locationId: number | null) {
  const jar = await cookies();
  if (locationId == null) {
    jar.delete(LAST_LOCATION_COOKIE);
  } else {
    jar.set(LAST_LOCATION_COOKIE, String(locationId), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
}

export async function createItem(_prev: ItemFormState, formData: FormData): Promise<ItemFormState> {
  const result = validate(formData);
  if ("state" in result) return result.state;
  const upload = await storePhotos(formData);
  if ("state" in upload) return upload.state;

  let id: number;
  try {
    id = db.transaction((tx) => {
      const row = tx.insert(items).values(result.data).returning({ id: items.id }).get();
      insertPhotoRows(tx, row.id, upload.stored);
      return row.id;
    });
  } catch (err) {
    await removePhotoFiles(upload.stored);
    throw err;
  }

  await rememberLocation(result.data.locationId);
  revalidateItem(id);
  redirect(formData.get("intent") === "another" ? `/items/new?added=${id}` : `/items/${id}`);
}

export async function updateItem(
  id: number,
  _prev: ItemFormState,
  formData: FormData,
): Promise<ItemFormState> {
  const result = validate(formData);
  if ("state" in result) return result.state;
  const upload = await storePhotos(formData);
  if ("state" in upload) return upload.state;

  let found: boolean;
  try {
    found = db.transaction((tx) => {
      const updated = tx
        .update(items)
        .set({ ...result.data, updatedAt: new Date() })
        .where(eq(items.id, id))
        .returning({ id: items.id })
        .get();
      if (!updated) return false;
      insertPhotoRows(tx, id, upload.stored);
      return true;
    });
  } catch (err) {
    await removePhotoFiles(upload.stored);
    throw err;
  }
  if (!found) {
    await removePhotoFiles(upload.stored);
    return { message: "This item no longer exists.", values: echoValues(formData) };
  }

  revalidateItem(id);
  redirect(`/items/${id}`);
}

export async function archiveItem(id: number) {
  db.update(items).set({ archivedAt: new Date(), updatedAt: new Date() }).where(eq(items.id, id)).run();
  revalidateItem(id);
}

export async function unarchiveItem(id: number) {
  db.update(items).set({ archivedAt: null, updatedAt: new Date() }).where(eq(items.id, id)).run();
  revalidateItem(id);
}

/** Permanent delete. Only allowed for archived items, so a delete always takes two deliberate steps. */
export async function deleteItem(id: number) {
  if (!isArchived(id)) throw new Error("Archive an item before deleting it.");
  const files = db
    .select({ filePath: photos.filePath, thumbPath: photos.thumbPath })
    .from(photos)
    .where(eq(photos.itemId, id))
    .all();
  db.delete(items).where(eq(items.id, id)).run(); // photo rows cascade
  await removePhotoFiles(files);
  revalidateItem();
  redirect("/items?archived=1");
}
