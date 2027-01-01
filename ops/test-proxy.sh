#!/usr/bin/env bash
set -euo pipefail
cert=$(mktemp -d)
trap 'rm -rf "$cert"' EXIT
openssl req -x509 -nodes -newkey rsa:2048 -days 1 -subj /CN=clinic.example.org \
  -keyout "$cert/key.pem" -out "$cert/fullchain.pem" 2>/dev/null
docker run --rm -v "$PWD/ops/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$cert:/etc/rk:ro" nginx:stable-alpine nginx -t
