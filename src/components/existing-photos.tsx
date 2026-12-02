"use client";

import { photoUrl, type PhotoKind } from "@/lib/items";
import { deletePhoto, makePrimaryPhoto } from "@/server/photos/actions";

type Photo = { id: number; kind: PhotoKind; isPrimary: boolean };

/** Saved photos on the edit page: set the cover photo or delete one. */
export function ExistingPhotos({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) return null;
  return (
    <section aria-label="Saved photos" className="space-y-2">
      <h2 className="text-sm font-medium">Saved photos</h2>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="space-y-1">
            <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route */}
              <img src={photoUrl(p.id, "thumb")} alt={`${p.kind} photo`} className="size-full object-cover" />
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-xs capitalize text-white">
                {p.isPrimary ? "Cover" : p.kind}
              </span>
            </div>
            <div className="flex gap-1 text-xs">
              {!p.isPrimary && (
                <form action={makePrimaryPhoto.bind(null, p.id)} className="flex-1">
                  <button className="w-full rounded border border-slate-300 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
                    Make cover
                  </button>
                </form>
              )}
              <form
                action={deletePhoto.bind(null, p.id)}
                className="flex-1"
                onSubmit={(e) => {
                  if (!confirm("Delete this photo?")) e.preventDefault();
                }}
              >
                <button className="w-full rounded border border-red-300 py-1 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950">
                  Delete
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
