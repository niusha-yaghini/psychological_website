#!/usr/bin/env bash
# Use only with reviewed, already prepared releases. No DDL or secrets here.
set -euo pipefail
cd /srv/rk
exec 9>/run/lock/rk-activate.lock
flock -n 9
[[ $1 =~ ^[a-f0-9]{40}$ ]]
next="/srv/rk/releases/$1"
[[ $(cat "$next/REVISION") == "$1" ]]
test -f "$next/backend/dist/server.js"
test -f "$next/backend/dist/worker.js"
test -f "$next/frontend/dist/index.html"
previous=$(readlink -e current || true)
mkdir -p shared/assets
cp -R "$next/frontend/dist/assets/." shared/assets/
switch_release() {
  ln -s "$1" "switch-$$" && mv -Tf "switch-$$" current &&
    systemctl restart rk@worker rk@server || return 1
  for i in {1..30}; do
    if curl -fsS --max-time 2 http://127.0.0.1:5000/ready >/dev/null &&
       curl -fsS --max-time 2 http://127.0.0.1:5001/metrics | grep -q '^rk_db_up 1'; then return 0; fi
    sleep 1
  done
  return 1
}
if ! switch_release "$next"; then
  echo 'Readiness failed' >&2
  if [[ $previous == /srv/rk/releases/* ]]; then
    switch_release "$previous" || { echo 'Rollback failed' >&2; exit 2; }
  fi
  exit 1
fi
echo "Activated $1"
