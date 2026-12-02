import { ItemForm } from "@/components/item-form";
import { createItem } from "@/server/items/actions";
import { listCategories, listLocationOptions } from "@/server/items/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add item" };

export default function NewItemPage() {
  const categories = listCategories().map((c) => ({ id: c.id, label: c.name }));
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Add item</h1>
      <ItemForm
        action={createItem}
        categories={categories}
        locations={listLocationOptions()}
        submitLabel="Save item"
      />
    </div>
  );
}
