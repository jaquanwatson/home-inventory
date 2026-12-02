// Shared item constants and helpers. Safe to import from client and server code.

export const CONDITIONS = ["new", "good", "fair", "poor"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const PHOTO_KINDS = ["item", "receipt", "label"] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];

export const DEFAULT_CATEGORIES = [
  "Clothes",
  "Shoes",
  "Electronics",
  "Furniture",
  "Tools",
  "Kitchen",
  "Other",
] as const;

/** Value of an item line: current replacement value, falling back to purchase price, times quantity. */
export function itemValueCents(item: {
  estValue: number | null;
  purchasePrice: number | null;
  quantity: number;
}): number {
  return (item.estValue ?? item.purchasePrice ?? 0) * item.quantity;
}

/** Cookie holding the last location used when adding an item, so batch-adding one room is fast. */
export const LAST_LOCATION_COOKIE = "lastLocationId";

/** URL of a stored photo, served by src/app/photos/[id]/route.ts. */
export function photoUrl(photoId: number, size: "full" | "thumb" = "full") {
  return size === "thumb" ? `/photos/${photoId}?size=thumb` : `/photos/${photoId}`;
}
