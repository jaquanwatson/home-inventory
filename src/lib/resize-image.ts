// Browser-only: shrink photos before upload so adding an item from a phone stays fast.

export const CLIENT_MAX_EDGE = 2000;
export const CLIENT_JPEG_QUALITY = 0.8;

type Drawable = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Drawable> {
  // createImageBitmap is fastest and applies EXIF orientation.
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // fall through: some browsers can decode formats (e.g. HEIC on Safari) only via <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Re-encodes an image as JPEG with its long edge capped at `maxEdge`.
 * Re-encoding through a canvas also drops EXIF (including GPS) before the photo leaves the phone.
 * Throws if the browser can't decode the file.
 */
export async function resizeImage(
  file: File,
  maxEdge = CLIENT_MAX_EDGE,
  quality = CLIENT_JPEG_QUALITY,
): Promise<File> {
  const image = await decode(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");
    ctx.drawImage(image.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error("Could not encode image");
    const name = file.name.replace(/\.[^.]*$/, "") || "photo";
    return new File([blob], `${name}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    image.close();
  }
}
