"use client";

import type { PhotoKind } from "@/lib/items";

export type PickedPhoto = { key: number; kind: PhotoKind; file: File; previewUrl: string };

type Props = {
  photos: PickedPhoto[];
  processing: number;
  error?: string;
  onAdd: (kind: PhotoKind, files: FileList | null) => void;
  onRemove: (key: number) => void;
  /** Show the big camera button (add flow) rather than the compact one (edit flow). */
  cameraFirst?: boolean;
};

const KIND_LABEL: Record<PhotoKind, string> = { item: "Item", receipt: "Receipt", label: "Label" };

/**
 * Photo inputs for the item form. The inputs have no `name`: the parent form appends the
 * resized files itself, so full-size originals never get uploaded.
 */
export function PhotoPicker({ photos, processing, error, onAdd, onRemove, cameraFirst }: Props) {
  const fileInput = (kind: PhotoKind, opts: { capture?: boolean; multiple?: boolean } = {}) => (
    <input
      type="file"
      accept="image/*"
      capture={opts.capture ? "environment" : undefined}
      multiple={opts.multiple}
      className="sr-only"
      data-kind={kind}
      onChange={(e) => {
        onAdd(kind, e.target.files);
        e.target.value = ""; // allow picking the same file again
      }}
    />
  );

  const secondary =
    "flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 focus-within:ring-2 focus-within:ring-blue-500 dark:border-slate-700 dark:hover:bg-slate-800";

  return (
    <section aria-label="Photos" className="space-y-3">
      <label
        className={
          cameraFirst
            ? "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-blue-400 bg-blue-50 px-4 py-6 text-blue-700 focus-within:ring-2 focus-within:ring-blue-500 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-300"
            : secondary
        }
      >
        <CameraIcon className={cameraFirst ? "size-8" : "mr-2 size-4"} />
        <span className={cameraFirst ? "text-base font-semibold" : ""}>Take photo</span>
        {fileInput("item", { capture: true })}
      </label>

      <div className="grid grid-cols-3 gap-2">
        <label className={secondary}>
          Library
          {fileInput("item", { multiple: true })}
        </label>
        <label className={secondary}>
          + Receipt
          {fileInput("receipt", { multiple: true })}
        </label>
        <label className={secondary}>
          + Label
          {fileInput("label", { multiple: true })}
        </label>
      </div>

      {(photos.length > 0 || processing > 0) && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p) => (
            <li key={p.key} className="relative aspect-square overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={p.previewUrl} alt={`${KIND_LABEL[p.kind]} photo`} className="size-full object-cover" />
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">
                {KIND_LABEL[p.kind]}
              </span>
              <button
                type="button"
                onClick={() => onRemove(p.key)}
                aria-label={`Remove ${KIND_LABEL[p.kind].toLowerCase()} photo`}
                className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                ×
              </button>
            </li>
          ))}
          {Array.from({ length: processing }, (_, i) => (
            <li
              key={`processing-${i}`}
              className="flex aspect-square animate-pulse items-center justify-center rounded-lg bg-slate-200 text-xs text-slate-500 dark:bg-slate-800"
            >
              Processing…
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 9.5 3.5h5a1.5 1.5 0 0 1 1.2.7L16.9 6h1.6A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-9Z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </svg>
  );
}
