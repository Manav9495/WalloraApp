#!/usr/bin/env bash
# Materialize ./assets before wrangler reads the asset directory.
#
# Locally, assets is a symlink to ../Wallora/assets and this is a no-op.
# On Cloudflare (or any checkout without the sibling Wallora folder) the
# symlink target does not exist, so this copies the assets in from
# WALLORA_ASSETS_SRC or a shallow clone of the public Wallora repo.
#
# Wired as `build.command` in wrangler.jsonc, so plain `npx wrangler deploy`
# runs it automatically (and `wrangler dev` runs it too, as a no-op locally).
set -euo pipefail
cd "$(dirname "$0")/.."

# -d follows symlinks: true when the local symlink resolves or assets is real.
if [ -d assets ]; then
  exit 0
fi

if [ -n "${WALLORA_ASSETS_SRC:-}" ]; then
  SRC="$WALLORA_ASSETS_SRC"
else
  rm -rf .wallora-src
  git clone --depth 1 https://github.com/Manav9495/Wallora.git .wallora-src
  SRC=".wallora-src/assets"
fi

rm -f assets
cp -R "$SRC" assets
rm -rf .wallora-src
