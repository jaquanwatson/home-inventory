# Nightly backup sidecar: consistent SQLite snapshot + incremental photo copies.
FROM alpine:3.20
RUN apk add --no-cache sqlite rsync tzdata
COPY backup.sh entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/backup.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
