#!/usr/bin/env bash
# Exercise the activation script in an isolated tree with no real services or databases.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
old=$(printf '%040d' 1)
new=$(printf '%040d' 2)
mkdir -p "$tmp/bin"
sed -e "s|/srv/rk|$tmp|g" -e "s|/run/lock|$tmp|g" ops/activate.sh > "$tmp/activate"
for rev in "$old" "$new"; do
  dir="$tmp/releases/$rev"
  mkdir -p "$dir/backend/dist" "$dir/frontend/dist/assets"
  echo "$rev" > "$dir/REVISION"
  touch "$dir/backend/dist/"{server,worker}.js "$dir/frontend/dist/index.html" "$dir/frontend/dist/assets/$rev.js"
done
cat > "$tmp/bin/curl" <<'MOCK'
#!/usr/bin/env bash
[[ $(cat current/REVISION) != "$BAD" ]] || exit 22
echo "rk_db_up 1"
MOCK
for bin in systemctl sleep; do ln -s /bin/true "$tmp/bin/$bin"; done
chmod +x "$tmp/bin/curl"
export PATH="$tmp/bin:$PATH"
bash "$tmp/activate" "$old"
if BAD="$new" bash "$tmp/activate" "$new"; then exit 1; else test "$?" = 1; fi
test "$(cat "$tmp/current/REVISION")" = "$old"
bash "$tmp/activate" "$new"
test "$(cat "$tmp/current/REVISION")" = "$new"
test -f "$tmp/shared/assets/$old.js"
echo "PASS simulated rollback in ${SECONDS}s"
