import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PhotoError, removePhotoFiles, resolvePhotoPath, storePhoto } from "./storage";

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "photos-test-"));
  process.env.PHOTOS_DIR = dir;
});
afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
  delete process.env.PHOTOS_DIR;
});

/** A JPEG carrying camera EXIF, GPS coordinates and a "rotate 90°" orientation flag. */
async function jpegWithGps(width: number, height: number) {
  const buf = await sharp({ create: { width, height, channels: 3, background: "#3366cc" } })
    .jpeg()
    .withMetadata({ orientation: 6 }) // withExif alone resets orientation to 1
    .withExifMerge({
      IFD0: { Make: "TestCam", Model: "X1" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "40/1 44/1 0/1", GPSLongitudeRef: "W", GPSLongitude: "73/1 59/1 0/1" },
    })
    .toBuffer();
  return new File([new Uint8Array(buf)], "IMG_0001.jpg", { type: "image/jpeg" });
}

describe("storePhoto", () => {
  it("writes a UUID-named original and thumbnail with no EXIF or GPS", async () => {
    const input = await jpegWithGps(800, 600);
    // sanity check: the input really carries GPS
    const inputMeta = await sharp(Buffer.from(await input.arrayBuffer())).metadata();
    expect(inputMeta.exif?.toString("latin1")).toContain("TestCam");
    expect(inputMeta.orientation).toBe(6);

    const stored = await storePhoto(input);
    expect(stored.filePath).toMatch(/^[0-9a-f-]{36}\.jpg$/);
    expect(stored.thumbPath).toMatch(/^[0-9a-f-]{36}_thumb\.jpg$/);

    for (const name of [stored.filePath, stored.thumbPath]) {
      const meta = await sharp(path.join(dir, name)).metadata();
      expect(meta.format).toBe("jpeg");
      expect(meta.exif).toBeUndefined();
      expect(meta.orientation).toBeUndefined();
    }
  });

  it("applies EXIF orientation to the pixels before stripping it", async () => {
    const stored = await storePhoto(await jpegWithGps(800, 600)); // orientation 6 = rotate 90°
    const meta = await sharp(path.join(dir, stored.filePath)).metadata();
    expect([meta.width, meta.height]).toEqual([600, 800]);
  });

  it("caps the original at 2000px and the thumbnail at 400px", async () => {
    const big = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#888" } })
      .png()
      .toBuffer();
    const stored = await storePhoto(new File([new Uint8Array(big)], "big.png", { type: "image/png" }));
    const original = await sharp(path.join(dir, stored.filePath)).metadata();
    const thumb = await sharp(path.join(dir, stored.thumbPath)).metadata();
    expect([original.width, original.height]).toEqual([2000, 1500]);
    expect([thumb.width, thumb.height]).toEqual([400, 300]);
  });

  it("does not enlarge small images", async () => {
    const small = await sharp({ create: { width: 200, height: 100, channels: 3, background: "#888" } }).jpeg().toBuffer();
    const stored = await storePhoto(new File([new Uint8Array(small)], "s.jpg", { type: "image/jpeg" }));
    const thumb = await sharp(path.join(dir, stored.thumbPath)).metadata();
    expect([thumb.width, thumb.height]).toEqual([200, 100]);
  });

  it("rejects disallowed MIME types", async () => {
    const file = new File(["<svg/>"], "x.svg", { type: "image/svg+xml" });
    await expect(storePhoto(file)).rejects.toThrow(PhotoError);
    await expect(storePhoto(new File(["x"], "x.heic", { type: "image/heic" }))).rejects.toThrow(/HEIC/);
  });

  it("checks the actual bytes, not the claimed type", async () => {
    const fake = new File(["definitely not a jpeg"], "evil.jpg", { type: "image/jpeg" });
    await expect(storePhoto(fake)).rejects.toThrow("That file isn't a readable image.");
    expect(await fs.readdir(dir).catch(() => [])).toEqual([]);
  });

  it("rejects empty and oversized files", async () => {
    await expect(storePhoto(new File([], "e.jpg", { type: "image/jpeg" }))).rejects.toThrow(/empty/);
    const huge = new File([new Uint8Array(15 * 1024 * 1024 + 1)], "h.jpg", { type: "image/jpeg" });
    await expect(storePhoto(huge)).rejects.toThrow(/15 MB/);
  });
});

describe("file paths", () => {
  it("refuses paths that escape the photos directory", () => {
    expect(() => resolvePhotoPath("../inventory.db")).toThrow(PhotoError);
    expect(() => resolvePhotoPath("sub/x.jpg")).toThrow(PhotoError);
    expect(resolvePhotoPath("abc.jpg")).toBe(path.join(dir, "abc.jpg"));
  });

  it("removes stored files and ignores missing ones", async () => {
    const stored = await storePhoto(await jpegWithGps(100, 100));
    await removePhotoFiles([stored, { filePath: "missing.jpg", thumbPath: "missing_thumb.jpg" }]);
    expect(await fs.readdir(dir)).toEqual([]);
  });
});
