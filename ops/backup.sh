#!/usr/bin/env bash
set -euo pipefail
umask 077
# Remote write-only destination, separate offline recovery key. Never accept SQL arguments.
[[ $RK_SCHEMA =~ ^[a-zA-Z0-9_]+$ && $RK_REMOTE =~ ^[a-zA-Z0-9_-]+:.+ ]]
stamp=$(date -u +%Y%m%dT%H%M%SZ)
file=$(mktemp)
trap 'rm -f "$file"' EXIT
bash "$(dirname "$0")/dump.sh" "$RK_SCHEMA" --defaults-extra-file=/etc/rk/backup.cnf |
  gzip -c | age -R /etc/rk/recipients.txt > "$file"
test -s "$file"
rclone copyto "$file" "$RK_REMOTE/$stamp.sql.gz.age" --immutable
dir=/var/lib/rk-monitor
echo "rk_backup_timestamp_seconds $(date +%s)" > "$dir/backup.prom.tmp"
chmod 644 "$dir/backup.prom.tmp"
mv "$dir/backup.prom.tmp" "$dir/backup.prom"
