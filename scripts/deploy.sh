#!/usr/bin/env bash
# Cloudflare Workers deploy for WalloraApp.
#
# Why this exists: `assets` in this repo is a symlink to ../Wallora/assets
# (local dev shares the website's library instead of duplicating 89 MB).
# On Cloudflare there is no sibling Wallora folder, so `wrangler deploy`
# fails with "Missing file or directory: .../assets". This script
# materializes a real copy of Wallora's assets first, then deploys.
#
# Cloudflare dashboard: set the deploy command to `bash scripts/deploy.sh`.
# Local test:  WALLORA_ASSETS_SRC=../Wallora/assets bash scripts/deploy.sh --dry-run
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -n "${WALLORA_ASSETS_SRC:-}" ]; then
  SRC="$WALLORA_ASSETS_SRC"
else
  rm -rf .wallora-src
  git clone --depth 1 https://github.com/Manav9495/Wallora.git .wallora-src
  SRC=".wallora-src/assets"
fi

# Replace the (possibly broken) symlink with a real copy. Locally the
# symlink points at a real folder and wrangler could follow it; in CI it
# points at a nonexistent ../Wallora/assets. Either way a copy deploys.
rm -f assets
cp -R "$SRC" assets
rm -rf .wallora-src

npx wrangler deploy "$@"
