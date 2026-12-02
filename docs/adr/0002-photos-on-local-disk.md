# 2. Store photos on local disk, re-encoded with sharp

- Status: Accepted
- Date: 2026-12-02

## Context

Every item can have several photos (the item, a receipt, a serial/model label). These are the
evidence for an insurance claim, so they must be kept reliably and backed up with the database.
Phone photos are 3-12 MB and carry EXIF metadata, including the GPS location of the home.
The app runs on one home machine, is single-user, and is only reachable over Tailscale.

Options considered: local disk, S3-compatible object storage (AWS S3, or MinIO in a container),
and storing image blobs in SQLite.

## Decision

Store photos as files under `./data/photos/` (configurable with `PHOTOS_DIR`), next to the database.

- **Resize on the phone first.** The browser redraws each photo on a canvas (max 2000px long
  edge, JPEG quality 0.8). Uploads drop from ~10 MB to under 1 MB, and EXIF never leaves the phone.
- **Never trust the upload.** The server checks the MIME type allowlist (JPEG, PNG, WebP), a 15 MB
  per-file limit and a 20-photo limit per submit, then checks the real format by decoding the bytes.
- **Re-encode everything with sharp.** The server applies EXIF orientation to the pixels, then
  writes a 2000px "original" and a 400px thumbnail as JPEG. sharp drops all metadata by default,
  so GPS data is stripped even if a client skipped the browser step.
- **UUID file names.** Files are named `<uuid>.jpg` / `<uuid>_thumb.jpg`; user input never touches
  a path. The database stores only these names, and `/photos/<id>` serves files by database id.

## Consequences

- One directory (`data/`) holds everything; backing it up backs up the whole inventory.
- No extra service, credentials or network dependency.
- The stored "original" is re-encoded, not byte-for-byte what the camera produced. That is the
  price of guaranteed metadata stripping, and 2000px is plenty for insurance documentation.
- iPhone HEIC photos depend on the browser converting them (Safari does). The prebuilt sharp
  cannot decode HEIC, so the server rejects it with a clear message.
- Files and rows can drift apart after a crash mid-upload (orphaned files). This is harmless
  and could be cleaned up by a maintenance script later.
- Moving to object storage later only affects `src/server/photos/storage.ts` and the serving route.
