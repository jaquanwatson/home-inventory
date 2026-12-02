"use server";

import { revalidatePath } from "next/cache";
import { removePhoto, setPrimary } from "./service";

function revalidateItem(itemId: number) {
  revalidatePath("/");
  revalidatePath("/items");
  revalidatePath(`/items/${itemId}`);
  revalidatePath(`/items/${itemId}/edit`);
}

export async function makePrimaryPhoto(photoId: number) {
  const photo = setPrimary(photoId);
  if (photo) revalidateItem(photo.itemId);
}

export async function deletePhoto(photoId: number) {
  const photo = await removePhoto(photoId);
  if (photo) revalidateItem(photo.itemId);
}
