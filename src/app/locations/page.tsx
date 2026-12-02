import { LocationForm } from "@/components/location-form";
import { LocationTree } from "@/components/location-tree";
import { formatCents } from "@/lib/money";
import { createLocation } from "@/server/locations/actions";
import { getLocationTree, listLocationOptions } from "@/server/locations/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Locations" };

export default async function LocationsPage({ searchParams }: { searchParams: Promise<{ parent?: string }> }) {
  const { roots, unassigned } = getLocationTree();
  const options = listLocationOptions();
  const parentParam = Number((await searchParams).parent);
  const parent = options.find((o) => o.id === parentParam);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Locations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Rooms, and the closets, shelves and bins inside them. Totals include everything nested inside.
        </p>
      </div>

      <section id="add" className="scroll-mt-20 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 font-medium">{parent ? `Add inside ${parent.label}` : "Add a location"}</h2>
        <LocationForm
          key={parent?.id ?? "root"}
          action={createLocation}
          parentOptions={options}
          initial={{ parentId: parent?.id ?? null }}
          submitLabel="Add"
          resetOnSuccess
        />
      </section>

      {roots.length > 0 ? (
        <LocationTree nodes={roots} options={options} />
      ) : (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700">
          No locations yet. Start with a room, like “Bedroom”.
        </p>
      )}

      {unassigned.count > 0 && (
        <p className="text-sm text-slate-500">
          {unassigned.count} {unassigned.count === 1 ? "item has" : "items have"} no location (
          {formatCents(unassigned.value)}).
        </p>
      )}
    </div>
  );
}
