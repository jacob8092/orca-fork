#!/usr/bin/env bash
# Fail if the built app can still phone home. Run after a build (needs ./out).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -d out/main ] || { echo "no out/main; run a build first" >&2; exit 1; }
fail=0

# 1. telemetry key and diagnostics endpoint must compile to null
if grep -rqE 'phc_[A-Za-z0-9]{20,}' out/main; then echo "FAIL: PostHog key embedded" >&2; fail=1; fi

# 2. egress guard must be bundled
grep -rq 'ORCA_EGRESS_BLOCKED' out/main || { echo "FAIL: egress guard missing from main bundle" >&2; fail=1; }

# 3. updater must stay disabled at source
grep -q 'return false' src/main/privacy/updater-availability.ts || { echo "FAIL: updater enabled" >&2; fail=1; }

# 4. crash upload must stay off
grep -q 'uploadToServer: false' src/main/crash-reporting/capture/crashpad-capture.ts || { echo "FAIL: crash upload on" >&2; fail=1; }

[ "$fail" = 0 ] && echo "ok: no telemetry, egress guard present, updater off"
exit "$fail"
