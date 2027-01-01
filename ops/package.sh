#!/usr/bin/env bash
set -euo pipefail
sha=$(git rev-parse HEAD)
test "$(node -v)" = "v$(cat .nvmrc)"
git diff --exit-code HEAD -- backend/src backend/prisma frontend/src frontend/public ops
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git archive HEAD backend/src backend/package.json backend/package-lock.json backend/tsconfig.json \
  backend/prisma.config.ts backend/prisma/schema.prisma backend/prisma/migrations .nvmrc ops | tar -x -C "$stage"
mkdir "$stage/frontend"
cp -R frontend/dist "$stage/frontend/"
test -s "$stage/frontend/dist/index.html"
if find "$stage" \( -name '.env*' -o -name '*.map' -o -name '*.log' -o -name 'generated' -o -type l \) | grep .; then exit 1; fi
if grep -rIlE '(-----BEGIN .*PRIVATE KEY|mysql://[^ ]+:[^ ]+@|X-Demo-Phone|dev-auth)' "$stage/frontend"; then exit 1; fi
echo "$sha" > "$stage/REVISION"
tar -czf "rk-$sha.tar.gz" -C "$stage" .
sha256sum "rk-$sha.tar.gz" > "rk-$sha.tar.gz.sha256"
