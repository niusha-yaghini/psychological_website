#!/usr/bin/env bash
set -euo pipefail
[[ $RK_HOST =~ ^[A-Za-z0-9.-]+$ ]]
expiry=$(timeout 15 openssl s_client -connect "$RK_HOST:443" -servername "$RK_HOST" \
  -verify_hostname "$RK_HOST" -verify_return_error </dev/null 2>/dev/null | openssl x509 -enddate -noout)
now=$(date +%s)
days=$(( ( $(date -d "${expiry#notAfter=}" +%s) - now ) / 86400 ))
# Contract-specific adapter returns available OTP message count as an integer.
credit=$(curl --fail --silent --max-time 10 --proto '=https' --config /etc/rk/credit.curl)
[[ $credit =~ ^(0|[1-9][0-9]{0,11})$ && $RK_MIN_CREDIT =~ ^[1-9][0-9]{0,11}$ ]]
dir=/var/lib/rk-monitor
{
  echo "rk_sms_credit_low $((credit < RK_MIN_CREDIT))"
  echo "rk_tls_days $days"
  echo "rk_probe_timestamp_seconds $now"
} > "$dir/probe.prom.tmp"
mv "$dir/probe.prom.tmp" "$dir/probe.prom"
