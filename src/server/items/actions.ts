"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, items } from "@/server/db";
import { categoryExists, isArchived, locationExists } from "./queries";
import { type FieldErrors, ITEM_FIELDS, type ItemInput, parseItemForm } from "./validation";

export type ItemFormState = {
  errors?: FieldErrors;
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

/** Validates the form and checks references; returns either data or a form state with errors. */
function validate(formData: FormData): { data: ItemInput } | { state: ItemFormState } {
  const parsed = parseItemForm(formData);
  const values = echoValues(formData);
  if (!parsed.success) {
    return { state: { errors: parsed.errors, message: "Please fix the highlighted fields.", values } };
  }
  const errors: FieldErrors = {};
  if (parsed.data.categoryId != null && !categoryExists(parsed.data.categoryId)) {
    errors.categoryId = ["Category not found"];
  }
  if (parsed.data.locationId != null && !locationExists(parsed.data.locationId)) {
    errors.locationId = ["Location not found"];
  }
  if (Object.keys(errors).length > 0) {
    return { state: { errors, message: "Please fix the highlighted fields.", values } };
  }
  return { data: parsed.data };
}

function revalidateItem(id?: number) {
  revalidatePath("/");
  revalidatePath("/items");
  if (id != null) revalidatePath(`/items/${id}`);
}

export async function createItem(_prev: ItemFormState, formData: FormData): Promise<ItemFormState> {
  const result = validate(formData);
  if ("state" in result) return result.state;

  const { id } = db.insert(items).values(result.data).returning({ id: items.id }).get();
  revalidateItem(id);
  redirect(`/items/${id}`);
}

export async function updateItem(
  id: number,
  _prev: ItemFormState,
  formData: FormData,
): Promise<ItemFormState> {
  const result = validate(formData);
  if ("state" in result) return result.state;

  const updated = db
    .update(items)
    .set({ ...result.data, updatedAt: new Date() })
    .where(eq(items.id, id))
    .returning({ id: items.id })
    .get();
  if (!updated) return { message: "This item no longer exists.", values: echoValues(formData) };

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
  db.delete(items).where(eq(items.id, id)).run();
  revalidateItem();
  redirect("/items?archived=1");
}
