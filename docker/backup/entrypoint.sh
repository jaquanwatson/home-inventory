#!/bin/sh
# Schedules backup.sh with cron (default 03:30 every night, in $TZ).
set -eu
SCHEDULE="${BACKUP_SCHEDULE:-30 3 * * *}"
echo "$SCHEDULE /usr/local/bin/backup.sh >> /proc/1/fd/1 2>&1" > /etc/crontabs/root
echo "Backups scheduled: '$SCHEDULE' (TZ=${TZ:-UTC}), keeping ${KEEP_DAYS:-30} days, writing to /backup"
if [ "${BACKUP_ON_START:-false}" = "true" ]; then /usr/local/bin/backup.sh; fi
exec crond -f -l 8
