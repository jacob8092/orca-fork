#!/usr/bin/env bash
# Install the locally built Orca from ./dist (run custom/scripts/build.sh first).
# Linux: AppImage to ~/.local/bin/orca-ide + desktop entry (no sudo); --deb installs the .deb with sudo. macOS: .app to /Applications.
# Usage: custom/scripts/install.sh [--deb]
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
dist=dist
[ -d "$dist" ] || { echo "no dist/; run custom/scripts/build.sh first" >&2; exit 1; }

latest() { ls -t "$dist"/$1 2>/dev/null | head -1 || true; }

case "$(uname -s)" in
  Linux)
    # Default is a per-user AppImage install: no sudo needed.
    img=$(latest '*.AppImage'); deb=$(latest '*.deb')
    if [ "${1:-}" = --deb ]; then
      [ -n "$deb" ] || { echo "no .deb in $dist/" >&2; exit 1; }
      sudo apt-get install -y "./$deb"
    else
      [ -n "$img" ] || { echo "no .AppImage in $dist/" >&2; exit 1; }
      mkdir -p "$HOME/.local/bin" "$HOME/.local/share/applications"
      # Rename over the target: replacing a running binary in place fails with "Text file busy".
      install -m 755 "$img" "$HOME/.local/bin/.orca-ide.new" && mv -f "$HOME/.local/bin/.orca-ide.new" "$HOME/.local/bin/orca-ide"
      cat > "$HOME/.local/share/applications/orca-ide.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Orca
Exec=$HOME/.local/bin/orca-ide %U
Categories=Development;IDE;
Terminal=false
MimeType=x-scheme-handler/orca;
DESKTOP
      echo "installed $HOME/.local/bin/orca-ide (add ~/.local/bin to PATH if missing)"
    fi ;;
  Darwin)
    app=$(ls -dt "$dist"/mac*/Orca.app 2>/dev/null | head -1)
    [ -n "$app" ] || { echo "no Orca.app in $dist/" >&2; exit 1; }
    rm -rf /Applications/Orca.app; cp -R "$app" /Applications/
    echo "installed /Applications/Orca.app" ;;
  *) echo "unsupported OS; run the installer in $dist/ manually" >&2; exit 1 ;;
esac
