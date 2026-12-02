"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { PhotoPicker, type PickedPhoto } from "@/components/photo-picker";
import { CONDITIONS, type PhotoKind } from "@/lib/items";
import { resizeImage } from "@/lib/resize-image";
import type { ItemFormState } from "@/server/items/actions";

type Option = { id: number; label: string };

type Props = {
  action: (prev: ItemFormState, formData: FormData) => Promise<ItemFormState>;
  categories: Option[];
  locations: Option[];
  /** Initial field values (strings, as they appear in inputs). */
  initial?: Record<string, string>;
  submitLabel: string;
  /** Add flow: big camera button first, plus a "Save & add another" button. */
  addMode?: boolean;
};

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

export function ItemForm({ action, categories, locations, initial = {}, submitLabel, addMode }: Props) {
  const photos = usePickedPhotos();

  // Attach the resized photos to the submitted form, then call the server action.
  const submitWithPhotos = async (prev: ItemFormState, formData: FormData) => {
    for (const p of photos.items) formData.append(`photo_${p.kind}`, p.file, p.file.name);
    return action(prev, formData);
  };
  const [state, formAction, pending] = useActionState(submitWithPhotos, {});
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

      <PhotoPicker
        photos={photos.items}
        processing={photos.processing}
        error={photos.error ?? errors.photos?.[0]}
        onAdd={photos.add}
        onRemove={photos.remove}
        cameraFirst={addMode}
      />

      {field("name", "Name *", text("name", { required: true, maxLength: 200 }))}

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

      <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-slate-200 bg-background/95 px-4 py-3 backdrop-blur dark:border-slate-800">
        {addMode && (
          <button
            type="submit"
            name="intent"
            value="another"
            disabled={pending || photos.processing > 0}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-3 font-medium hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Save &amp; add another
          </button>
        )}
        <button
          type="submit"
          disabled={pending || photos.processing > 0}
          className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : photos.processing > 0 ? "Processing photos…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

/** Photos picked in the form: resized on the device, with object-URL previews that get cleaned up. */
function usePickedPhotos() {
  const [items, setItems] = useState<PickedPhoto[]>([]);
  const [processing, setProcessing] = useState(0);
  const [error, setError] = useState<string>();
  const nextKey = useRef(0); // crypto.randomUUID needs HTTPS; plain counters work over a Tailscale IP too
  const latest = useRef(items);
  latest.current = items;

  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), []);

  const add = async (kind: PhotoKind, files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    setError(undefined);
    setProcessing((n) => n + list.length);
    for (const original of list) {
      let file: File | null;
      try {
        file = await resizeImage(original);
      } catch {
        // The browser couldn't decode it; let the server try if it's a format it accepts.
        file = /^image\/(jpeg|png|webp)$/.test(original.type) ? original : null;
      }
      setProcessing((n) => n - 1);
      if (!file) {
        setError(`Couldn't read "${original.name}". Try a JPEG or PNG.`);
        continue;
      }
      const picked = { key: nextKey.current++, kind, file, previewUrl: URL.createObjectURL(file) };
      setItems((prev) => [...prev, picked]);
    }
  };

  const remove = (key: number) => {
    const photo = items.find((p) => p.key === key);
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setItems((prev) => prev.filter((p) => p.key !== key));
  };

  return { items, processing, error, add, remove };
}

const DETAIL_FIELDS = ["brand", "model", "serialNumber", "color", "size", "purchaseDate", "notes"];
function hasDetails(values: Record<string, string>) {
  return DETAIL_FIELDS.some((f) => values[f]);
}
