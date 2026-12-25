#!/usr/bin/env bash
# Build every game prop from src/*.sculta into glb/ (game-ready, Y-up) and previews/ (PNG).
# Requires Node.js. Uses the sculta-3d npm CLI (set SCULTA_CMD to override, e.g. a local build).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CMD="${SCULTA_CMD:-npx -y sculta-3d@0.5.0}"
mkdir -p "$HERE/glb" "$HERE/previews"
fail=0
for src in "$HERE"/src/*.sculta; do
  name="$(basename "$src" .sculta)"
  echo "== $name"
  if ! $CMD eval --strict --scene --unit m \
      --out "$HERE/glb/$name.glb" \
      --render "$HERE/previews/$name.png" --view quad --size 512 \
      < "$src"; then
    echo "FAILED: $name" >&2
    fail=1
  fi
done
[ $fail -eq 0 ] || exit 1
# Attach textures (Sculta has no image-texture binding, so this is a post-process step).
node "$HERE/texture_glb.mjs" "$HERE/glb"
