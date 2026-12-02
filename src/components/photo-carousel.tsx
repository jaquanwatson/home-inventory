import { photoUrl, type PhotoKind } from "@/lib/items";

type Photo = { id: number; kind: PhotoKind };

/** Swipeable photo strip using CSS scroll snap; tap a photo to open it full size. */
export function PhotoCarousel({ photos, alt }: { photos: Photo[]; alt: string }) {
  if (photos.length === 0) return null;
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      {photos.map((p, i) => (
        <a
          key={p.id}
          href={photoUrl(p.id)}
          target="_blank"
          rel="noopener"
          className={`relative shrink-0 snap-center overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 ${photos.length === 1 ? "w-full" : "w-[85%] sm:w-[60%]"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route */}
          <img
            src={photoUrl(p.id)}
            alt={`${alt}: ${p.kind} photo ${i + 1} of ${photos.length}`}
            loading={i === 0 ? "eager" : "lazy"}
            className="aspect-[4/3] w-full object-cover"
          />
          {p.kind !== "item" && (
            <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs capitalize text-white">
              {p.kind}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}
