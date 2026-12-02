"use client";

import { deleteItem } from "@/server/items/actions";

export function DeleteItemButton({ id, name }: { id: number; name: string }) {
  return (
    <form
      action={deleteItem.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(`Permanently delete "${name}"? This can't be undone.`)) e.preventDefault();
      }}
    >
      <button type="submit" className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950">
        Delete permanently
      </button>
    </form>
  );
}
