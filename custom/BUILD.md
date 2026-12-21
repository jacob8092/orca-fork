# Build and install this custom Orca

Local build, no telemetry, no updater, no connection to the original developer's servers.

```bash
git clone -b custom <this repo>
cd <repo>
custom/scripts/build.sh      # needs Node 22 and pnpm 12.18; builds ./dist
custom/scripts/install.sh    # Linux: ~/.local/bin/orca-ide (no sudo); macOS: /Applications
```

- `--unpack-only` skips the installer; `--deb` also builds a .deb (Linux).
- Without Docker, `build.sh` uses a host-toolchain shim for the native helpers.
- `custom/scripts/verify-no-telemetry.sh` runs at the end of the build and fails if telemetry or the updater is present.
