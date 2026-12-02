"use client";

import { useState, useTransition } from "react";
import { deleteLocation } from "@/server/locations/actions";

export function DeleteLocationButton({ id, name, itemCount }: { id: number; name: string; itemCount: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const onClick = () => {
    const consequence =
      itemCount === 0
        ? ""
        : ` ${itemCount === 1 ? "The 1 item" : `The ${itemCount} items`} in it will be kept but no longer have a location.`;
    if (!confirm(`Delete “${name}”?${consequence}`)) return;
    startTransition(async () => {
      const result = await deleteLocation(id);
      setError(result.ok ? undefined : result.message);
    });
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}
