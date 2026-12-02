#!/bin/sh
# Snapshot /data (database + photos) into /backup/<timestamp>/.
#
# - The database is copied with SQLite's online backup API, so it's consistent even while the app
#   is writing, then checked with PRAGMA integrity_check.
# - Photos are copied with rsync --link-dest: files unchanged since the previous snapshot become
#   hard links, so each nightly snapshot is complete but only new photos take extra space.
# - Snapshots older than KEEP_DAYS are deleted (the newest one is always kept).
set -eu

DATA="${DATA_DIR:-/data}"
BACKUP="${BACKUP_ROOT:-/backup}"
KEEP_DAYS="${KEEP_DAYS:-30}"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
DEST="$BACKUP/$STAMP"
TMP="$BACKUP/.in-progress-$STAMP"

log() { echo "[backup $(date '+%F %T')] $*"; }

if [ ! -f "$DATA/inventory.db" ]; then
  log "no database at $DATA/inventory.db yet; nothing to back up"
  exit 0
fi

mkdir -p "$TMP"
trap 'rm -rf "$TMP"' EXIT

sqlite3 "$DATA/inventory.db" ".backup '$TMP/inventory.db'"
result="$(sqlite3 "$TMP/inventory.db" 'PRAGMA integrity_check;')"
if [ "$result" != "ok" ]; then
  log "integrity check failed: $result"
  exit 1
fi

mkdir -p "$TMP/photos"
if [ -d "$DATA/photos" ]; then
  if [ -d "$BACKUP/latest/photos" ]; then
    rsync -a --delete --link-dest="$BACKUP/latest/photos/" "$DATA/photos/" "$TMP/photos/"
  else
    rsync -a --delete "$DATA/photos/" "$TMP/photos/"
  fi
fi

mv "$TMP" "$DEST"
trap - EXIT
ln -sfn "$STAMP" "$BACKUP/latest"
log "snapshot $DEST ($(du -sh "$DEST" | cut -f1), $(find "$DEST/photos" -type f | wc -l) photo files)"

# Prune old snapshots, never the one we just made.
find "$BACKUP" -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime +"$KEEP_DAYS" ! -name "$STAMP" -print -exec rm -rf {} + |
  while read -r old; do log "pruned $old"; done
