"use client";

import { useActionState, useState } from "react";
import type { LocationFormState } from "@/server/locations/actions";

type Option = { id: number; label: string };

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

/** Name + parent form, used both to add a location and to rename/move one. */
export function LocationForm({
  action,
  parentOptions,
  initial = {},
  submitLabel,
  resetOnSuccess,
}: {
  action: (prev: LocationFormState, formData: FormData) => Promise<LocationFormState>;
  parentOptions: Option[];
  initial?: { name?: string; parentId?: number | null };
  submitLabel: string;
  resetOnSuccess?: boolean;
}) {
  const [formKey, setFormKey] = useState(0);
  const [state, formAction, pending] = useActionState(async (prev: LocationFormState, fd: FormData) => {
    const next = await action(prev, fd);
    if (next.ok && resetOnSuccess) setFormKey((k) => k + 1);
    return next;
  }, {});

  return (
    <form key={formKey} action={formAction} className="space-y-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Name
          <input
            name="name"
            defaultValue={initial.name ?? ""}
            required
            maxLength={100}
            placeholder="Bedroom, Hall closet, Bin 3"
            aria-invalid={!!state.errors?.name}
            className={inputClass}
          />
          {state.errors?.name?.map((e) => (
            <span key={e} className="mt-1 block text-sm text-red-600">
              {e}
            </span>
          ))}
        </label>
        <label className="block text-sm font-medium">
          Inside
          <select name="parentId" defaultValue={initial.parentId ?? ""} className={inputClass}>
            <option value="">— Nothing (it&apos;s a room)</option>
            {parentOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          {state.errors?.parentId?.map((e) => (
            <span key={e} className="mt-1 block text-sm text-red-600">
              {e}
            </span>
          ))}
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        {state.message && (
          <span role="status" className={`text-sm ${state.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
