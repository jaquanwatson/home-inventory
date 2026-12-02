"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, locations } from "@/server/db";
import { getLocation, hasChildLocations, locationWithDescendants } from "./queries";
import { type LocationFieldErrors, parseLocationForm } from "./validation";

export type LocationFormState = {
  ok?: boolean;
  errors?: LocationFieldErrors;
  message?: string;
};

function revalidateAll() {
  // Location names and totals appear on most pages.
  revalidatePath("/", "layout");
}

export async function createLocation(_prev: LocationFormState, formData: FormData): Promise<LocationFormState> {
  const parsed = parseLocationForm(formData);
  if (!parsed.success) return { errors: parsed.errors };
  const { name, parentId } = parsed.data;
  if (parentId != null && !getLocation(parentId)) return { errors: { parentId: ["Parent not found"] } };

  db.insert(locations).values({ name, parentId }).run();
  revalidateAll();
  return { ok: true, message: `Added “${name}”.` };
}

export async function updateLocation(
  id: number,
  _prev: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const parsed = parseLocationForm(formData);
  if (!parsed.success) return { errors: parsed.errors };
  const { name, parentId } = parsed.data;
  if (!getLocation(id)) return { message: "This location no longer exists." };
  if (parentId != null) {
    if (!getLocation(parentId)) return { errors: { parentId: ["Parent not found"] } };
    // Moving a location inside itself (or one of its own containers) would create a loop.
    if (locationWithDescendants(id).includes(parentId)) {
      return { errors: { parentId: ["Can't move a location inside itself"] } };
    }
  }

  db.update(locations).set({ name, parentId }).where(eq(locations.id, id)).run();
  revalidateAll();
  return { ok: true, message: "Saved." };
}

/** Deletes an empty-of-children location. Items in it become unassigned (they are not deleted). */
export async function deleteLocation(id: number): Promise<LocationFormState> {
  if (hasChildLocations(id)) {
    return { message: "Move or delete the locations inside it first." };
  }
  db.delete(locations).where(eq(locations.id, id)).run();
  revalidateAll();
  return { ok: true };
}
