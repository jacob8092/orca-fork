#!/usr/bin/env bash
# Local build + installer for the current checkout.
# Usage: custom/scripts/build.sh [--unpack-only] [--skip-install] [--deb]
#   --deb: also build a .deb on Linux (default: AppImage only)
#   default: installer for the host OS (mac/linux/win) into ./dist
#   --unpack-only: unpacked app dir only (fast, no installer)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

unpack=0 skip_install=0 deb=0
for a in "$@"; do
  case $a in
    --unpack-only) unpack=1 ;;
    --skip-install) skip_install=1 ;;
    --deb) deb=1 ;;
    *) echo "unknown arg: $a" >&2; exit 2 ;;
  esac
done

need=$(node -p "require('./package.json').packageManager.split('@')[1].split('+')[0]")
have=$(pnpm -v)
[ "$have" = "$need" ] || echo "warn: pnpm $have, repo pins $need" >&2

# No Docker access: compile native helpers with the host toolchain instead.
rm -f node_modules/.bin/docker
if ! docker info >/dev/null 2>&1; then
  echo "docker unavailable; using custom/scripts/docker-shim (host toolchain)" >&2
  # pnpm rewrites PATH, but always keeps node_modules/.bin first.
  mkdir -p node_modules/.bin && ln -sf "$PWD/custom/scripts/docker-shim/docker" node_modules/.bin/docker
  export ORCA_CUSTOM_SKIP_GLIBC_FLOOR=1
fi

[ "$skip_install" = 1 ] || { pnpm install --frozen-lockfile && pnpm -C mobile install --frozen-lockfile; } # mobile web bundle needs its own deps

if [ "$unpack" = 1 ]; then
  pnpm run build:unpack
else
  case "$(uname -s)" in
    # AppImage (+ deb on request) only: upstream's build:linux also builds an rpm, which needs rpmbuild.
    Linux)
      arch=$(node -p "process.arch")
      # Selects the orca-linux-arm64.AppImage artifact name the package contract expects.
      if [ "$arch" = arm64 ]; then export ORCA_LINUX_ARM64_RELEASE=1; else unset ORCA_LINUX_ARM64_RELEASE; fi
      pnpm run build:desktop && pnpm run ensure:electron-runtime
      pnpm exec electron-builder --config config/electron-builder.config.cjs --linux AppImage $([ "$deb" = 1 ] && echo deb) "--$arch" ;;
    Darwin) pnpm run build:mac ;;
    MINGW*|MSYS*|CYGWIN*) pnpm run build:win ;;
    *) echo "unsupported OS" >&2; exit 1 ;;
  esac
fi
custom/scripts/verify-no-telemetry.sh
echo "artifacts:"; ls -1 dist 2>/dev/null || true
