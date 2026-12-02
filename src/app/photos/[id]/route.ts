import fs from "node:fs/promises";
import { getPhoto } from "@/server/photos/service";
import { resolvePhotoPath } from "@/server/photos/storage";

// Serves stored photos by database id. File paths come from the database, never from the URL.
// GET /photos/12          -> full-size image
// GET /photos/12?size=thumb -> 400px thumbnail
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,15}$/.test(id)) return new Response("Not found", { status: 404 });

  const photo = getPhoto(Number(id));
  if (!photo) return new Response("Not found", { status: 404 });

  const thumb = new URL(request.url).searchParams.get("size") === "thumb";
  try {
    const data = await fs.readFile(resolvePhotoPath(thumb ? photo.thumbPath : photo.filePath));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(data.length),
        // Photo ids are never reused and files never change, so cache aggressively (privately).
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
