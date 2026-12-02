import Link from "next/link";
import { cookies } from "next/headers";
import { ItemForm } from "@/components/item-form";
import { LAST_LOCATION_COOKIE } from "@/lib/items";
import { createItem } from "@/server/items/actions";
import { getItem, listCategories } from "@/server/items/queries";
import { listLocationOptions } from "@/server/locations/queries";
import { parseIdParam } from "../[id]/parse-id";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add item" };

export default async function NewItemPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string }>;
}) {
  const { added } = await searchParams;
  const addedItem = added ? await getItem(parseIdParam(added) ?? 0) : undefined;

  const locations = listLocationOptions();
  // Default to the last location used, so adding a whole room in one go is quick.
  const lastLocation = (await cookies()).get(LAST_LOCATION_COOKIE)?.value ?? "";
  const locationId = locations.some((l) => String(l.id) === lastLocation) ? lastLocation : "";

  return (
    <div className="space-y-4">
      {addedItem && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-300">
          Saved “{addedItem.name}”.{" "}
          <Link href={`/items/${addedItem.id}`} className="font-medium underline">
            View
          </Link>
        </p>
      )}
      <h1 className="text-xl font-semibold">Add item</h1>
      <ItemForm
        // A fresh form (and fresh photo picker) after each "Save & add another"
        key={added ?? "new"}
        action={createItem}
        categories={listCategories().map((c) => ({ id: c.id, label: c.name }))}
        locations={locations}
        initial={{ locationId }}
        submitLabel="Save"
        addMode
      />
    </div>
  );
}
