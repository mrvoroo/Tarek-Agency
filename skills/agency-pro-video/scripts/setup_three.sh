#!/usr/bin/env bash
# Usage: setup_three.sh [dir]  -> puts three.js in dir (default ./three). npm first, GitHub as fallback.
set -e
D="${1:-three}"; [ -f "$D/build/three.module.js" ] && { echo "three.js already in $D"; exit 0; }
T=$(mktemp -d)
if (cd "$T" && npm pack three@0.180.0 --silent >/dev/null 2>&1 && tar xzf three-*.tgz); then mkdir -p "$D"; cp -r "$T"/package/build "$T"/package/examples "$D"/
else git clone --depth 1 --branch r180 --filter=blob:none --sparse https://github.com/mrdoob/three.js.git "$D"
 (cd "$D" && git sparse-checkout set --no-cone /build/ /examples/jsm/); fi
rm -rf "$T"; echo "three.js -> $D"
