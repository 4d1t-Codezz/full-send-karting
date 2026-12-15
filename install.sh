#!/bin/bash
# Full Send Karting installer for macOS: downloads the latest release and puts the app in Applications.
set -euo pipefail
REPO="4d1t-Codezz/full-send-karting"
ARCH=$(uname -m); [ "$ARCH" = "arm64" ] || ARCH="x64"
URL="https://github.com/$REPO/releases/latest/download/Full-Send-Karting-mac-$ARCH.zip"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
echo "Downloading Full Send Karting for $ARCH Mac..."
curl -fL --progress-bar "$URL" -o "$TMP/fsk.zip"
DEST="/Applications"; [ -w "$DEST" ] || DEST="$HOME/Applications"; mkdir -p "$DEST"
rm -rf "$DEST/Full Send Karting.app" "$DEST/Houston Kart Sim.app"  # the second is this game's old name; laps and settings are kept
ditto -x -k "$TMP/fsk.zip" "$DEST"
xattr -cr "$DEST/Full Send Karting.app" 2>/dev/null || true
echo "Installed: $DEST/Full Send Karting.app"
open "$DEST/Full Send Karting.app"
