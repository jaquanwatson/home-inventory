import Link from "next/link";
import { itemSearchHref } from "@/lib/item-search";
import { formatCents } from "@/lib/money";
import { updateLocation } from "@/server/locations/actions";
import type { LocationOption } from "@/server/locations/queries";
import { type LocationNode, subtreeIds } from "@/server/locations/tree";
import { DeleteLocationButton } from "./delete-location-button";
import { LocationForm } from "./location-form";

/** Nested list of locations with rolled-up item counts and values, and inline edit controls. */
export function LocationTree({ nodes, options }: { nodes: LocationNode[]; options: LocationOption[] }) {
  if (nodes.length === 0) return null;
  return (
    <ul className="space-y-2">
      {nodes.map((node) => (
        <LocationTreeNode key={node.id} node={node} options={options} />
      ))}
    </ul>
  );
}

function LocationTreeNode({ node, options }: { node: LocationNode; options: LocationOption[] }) {
  const excluded = new Set(subtreeIds(node)); // can't move a location inside itself
  const own = node.total.count - node.children.reduce((n, c) => n + c.total.count, 0);
  return (
    <li>
      <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <Link href={itemSearchHref({ locationId: node.id })} className="font-medium hover:underline">
              {node.name}
            </Link>
            <p className="text-xs text-slate-500">
              {node.total.count} {node.total.count === 1 ? "item" : "items"}
              {node.children.length > 0 && own !== node.total.count && ` (${own} directly here)`}
            </p>
          </div>
          <span className="shrink-0 text-sm font-medium tabular-nums">{formatCents(node.total.value)}</span>
        </div>
        <details className="group border-t border-slate-100 dark:border-slate-800">
          <summary className="cursor-pointer list-none px-3 py-1.5 text-xs text-blue-600 hover:underline">
            <span className="group-open:hidden">Edit</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          <div className="space-y-3 px-3 pb-3">
            <LocationForm
              action={updateLocation.bind(null, node.id)}
              parentOptions={options.filter((o) => !excluded.has(o.id))}
              initial={{ name: node.name, parentId: node.parentId }}
              submitLabel="Save"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/locations?parent=${node.id}#add`}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                + Add inside
              </Link>
              {node.children.length === 0 && (
                <DeleteLocationButton id={node.id} name={node.name} itemCount={node.own.count} />
              )}
            </div>
          </div>
        </details>
      </div>
      {node.children.length > 0 && (
        <div className="ml-4 mt-2 border-l-2 border-slate-200 pl-3 dark:border-slate-800">
          <LocationTree nodes={node.children} options={options} />
        </div>
      )}
    </li>
  );
}
