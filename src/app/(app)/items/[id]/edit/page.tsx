import { notFound } from "next/navigation";
import { ExistingPhotos } from "@/components/existing-photos";
import { ItemForm } from "@/components/item-form";
import { centsToInput } from "@/lib/money";
import { updateItem } from "@/server/items/actions";
import { getItem, listCategories } from "@/server/items/queries";
import { listLocationOptions } from "@/server/locations/queries";
import { parseIdParam } from "../parse-id";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit item" };

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseIdParam((await params).id);
  const item = id ? await getItem(id) : undefined;
  if (!item) notFound();

  const initial: Record<string, string> = {
    name: item.name,
    categoryId: item.categoryId?.toString() ?? "",
    locationId: item.locationId?.toString() ?? "",
    brand: item.brand ?? "",
    model: item.model ?? "",
    serialNumber: item.serialNumber ?? "",
    color: item.color ?? "",
    size: item.size ?? "",
    condition: item.condition ?? "",
    quantity: item.quantity.toString(),
    purchaseDate: item.purchaseDate ?? "",
    purchasePrice: centsToInput(item.purchasePrice),
    estValue: centsToInput(item.estValue),
    notes: item.notes ?? "",
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Edit {item.name}</h1>
      <ExistingPhotos photos={item.photos} />
      <ItemForm
        action={updateItem.bind(null, item.id)}
        categories={listCategories().map((c) => ({ id: c.id, label: c.name }))}
        locations={listLocationOptions()}
        initial={initial}
        submitLabel="Save changes"
      />
    </div>
  );
}
