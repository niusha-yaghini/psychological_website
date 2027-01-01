#!/usr/bin/env bash
# No concurrent DDL. Keep trigger DDL separate so normalization never touches user rows.
set -euo pipefail
schema=$1
shift
args=("$@" --skip-add-drop-table --skip-comments --skip-dump-date --set-gtid-purged=OFF --no-tablespaces --hex-blob)
mysqldump "${args[@]}" --single-transaction --quick --skip-triggers "$schema"
# MySQL can preserve a trailing statement terminator in single-statement trigger definitions.
mysqldump "${args[@]}" --no-data --no-create-info --triggers "$schema" |
  sed 's/; \*\/;;$/ *\/;;/'
