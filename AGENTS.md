# WalloraApp — project rules (always remember)

## MANDATORY FIRST RULE: License & IP compliance (MDB-IP-001)

Apply this before any other instruction, even when the request does not mention licensing.

Before importing or reusing any skill, library, asset, font, image, prompt or other external resource:

1. Identify its creator, source URL and license.
2. Import and preserve the license text, copyright notice and attribution.
3. Record commercial-use, modification and redistribution restrictions.
4. Never replace a third-party license with a Manav Portfolio license.
5. If the license is unclear, mark it `LICENSE-REVIEW-REQUIRED` and stop until it is resolved.

Never assume publicly accessible content is free to use.

- Full rule: `AGENTS.md` in https://github.com/Manav9495/MP-Design-Rull-Book
- This project's registry: `THIRD-PARTY-NOTICES.md`, `THIRD-PARTY-LICENSES.md`, `LICENSE` and `NOTICE.md`.

- **Brand:** Wallora. Never reintroduce PixelCanvas / pixalCanvas / WallScape naming.
- **App, not website:** this is the installable PWA companion to `../Wallora/`.
  Same catalogue, same dark Liquid Glass world, same LightTunnel opening.
  Five bottom tabs (Explore · Browse · Search · Saved · Profile), stacked
  screens with back handling, sheets and toasts. Sized for iPhone 17 Pro
  (402 × 874); the device frame shows only on desktop/tablet browsers.
- **Shared browser storage (same origin as the website):** accounts, likes
  and the session live in `wallora-users`, `wallora-session`, `wallora-likes`;
  uploads live in IndexedDB (`wallora-db`). Demo only — no server, no real
  auth, no payments. Don't claim otherwise in UI copy.
- **Rules carried over from the website:** no guest dashboard (Profile tab
  shows auth, never a guest dashboard), downloads need an account (guests
  get the auth-gate sheet), guests get the auth-gate sheet on a 12-minute
  timer, likes work without an account, and everything is dark-only — no
  light theme, no theme toggle.
- **Assets are a symlink:** `assets` → `../Wallora/assets`. Keep `Wallora`
  and `WalloraApp` side by side, or copy `Wallora/assets` in if the app is
  moved/deployed alone.
- **Copied files stay in sync with `../Wallora/`:** `js/data.js`,
  `js/image-meta.js`, `js/store.js` and `js/light-tunnel.js` are copies from
  the website. After changing them there, copy them here and verify with
  `diff -q`. Keep `js/light-tunnel.js` in sync with
  `skills/light-tunnel/references/light-tunnel.js` too.
- **Skills:** project skills live in the root-level `skills/` folder (64
  skills + `skills-lock.json`, synced from the rule book
  `MP-Design-Rull-Book`, the source of truth). Never edit the copies
  here — update the book, then run
  `node scripts/sync-skills.mjs --apply WalloraApp` from the book, or check
  drift with `node scripts/sync-skills.mjs --check WalloraApp`.
- **PWA:** after CSS/JS changes, bump `CACHE` in `sw.js` so installed copies
  pick them up. Keep paths relative.
- **Deploy (Cloudflare Workers):** `npx wrangler deploy` is enough.
  `wrangler.jsonc` sets `build.command` to `scripts/prepare-assets.sh`,
  which wires up `assets` when the `../Wallora/assets` symlink target is
  missing (CI/Cloudflare) and is a no-op locally. `.assetsignore` keeps
  `skills/`, `screenshots/` etc. out of the upload; worker is `walloraapp`.
- **No new pages for updates:** apply changes directly to the existing
  screens in `index.html` / `css/app.css` / `js/app.js` — no separate
  preview, concept or changelog pages.
