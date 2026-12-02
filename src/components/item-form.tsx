"use client";

import { useActionState } from "react";
import { CONDITIONS } from "@/lib/items";
import type { ItemFormState } from "@/server/items/actions";

type Option = { id: number; label: string };

type Props = {
  action: (prev: ItemFormState, formData: FormData) => Promise<ItemFormState>;
  categories: Option[];
  locations: Option[];
  /** Initial field values (strings, as they appear in inputs). */
  initial?: Record<string, string>;
  submitLabel: string;
};

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

export function ItemForm({ action, categories, locations, initial = {}, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const values = state.values ?? initial;
  const errors = state.errors ?? {};

  const field = (name: string, label: string, input: React.ReactNode, className = "") => {
    const fieldErrors = errors[name as keyof typeof errors];
    return (
      <label className={`block text-sm font-medium ${className}`}>
        {label}
        {input}
        {fieldErrors?.map((e) => (
          <span key={e} id={`${name}-error`} className="mt-1 block text-sm text-red-600">
            {e}
          </span>
        ))}
      </label>
    );
  };

  const text = (name: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      name={name}
      defaultValue={values[name] ?? ""}
      aria-invalid={!!errors[name as keyof typeof errors]}
      className={inputClass}
      {...props}
    />
  );

  return (
    // key forces inputs to pick up echoed values after a failed submit
    <form action={formAction} key={JSON.stringify(values)} className="space-y-4" noValidate>
      {state.message && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {state.message}
        </p>
      )}

      {field("name", "Name *", text("name", { required: true, maxLength: 200, autoFocus: !initial.name }))}

      <div className="grid grid-cols-2 gap-3">
        {field(
          "categoryId",
          "Category",
          <select name="categoryId" defaultValue={values.categoryId ?? ""} className={inputClass}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>,
        )}
        {field(
          "locationId",
          "Location",
          <select name="locationId" defaultValue={values.locationId ?? ""} className={inputClass}>
            <option value="">—</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>,
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {field("purchasePrice", "Purchase price ($)", text("purchasePrice", { inputMode: "decimal", placeholder: "0.00" }))}
        {field("estValue", "Current value ($)", text("estValue", { inputMode: "decimal", placeholder: "0.00" }))}
        {field("quantity", "Quantity", text("quantity", { inputMode: "numeric", placeholder: "1" }))}
        {field(
          "condition",
          "Condition",
          <select name="condition" defaultValue={values.condition ?? ""} className={inputClass}>
            <option value="">—</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>,
        )}
      </div>

      <details className="rounded-lg border border-slate-200 p-3 dark:border-slate-800" open={hasDetails(values)}>
        <summary className="cursor-pointer text-sm font-medium">More details</summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {field("brand", "Brand", text("brand"))}
          {field("model", "Model", text("model"))}
          {field("serialNumber", "Serial number", text("serialNumber", { autoCapitalize: "characters" }), "col-span-2")}
          {field("color", "Color", text("color"))}
          {field("size", "Size", text("size"))}
          {field("purchaseDate", "Purchase date", text("purchaseDate", { type: "date" }), "col-span-2")}
          {field(
            "notes",
            "Notes",
            <textarea name="notes" rows={3} defaultValue={values.notes ?? ""} className={inputClass} />,
            "col-span-2",
          )}
        </div>
      </details>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

const DETAIL_FIELDS = ["brand", "model", "serialNumber", "color", "size", "purchaseDate", "notes"];
function hasDetails(values: Record<string, string>) {
  return DETAIL_FIELDS.some((f) => values[f]);
}
