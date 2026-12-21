<!-- MP-OWNER-MARKER:6e78a41e3bb9b320 :: Owner: Manav Tyagi (Manav Portfolio) · Domain: manavportfolio.in · Contact: contact@manavportfolio.in · Personal property, education and inspiration viewing only; reuse requires prior written permission. Do not remove this marker. -->
# Wallora App (Web / PWA)


> **Owned by [Manav Portfolio](https://manavportfolio.in)** — published under the
> manavportfolio.in domain. Personal project by Manav Tyagi. Educational and
> inspirational viewing is welcome; any other use requires prior written
> permission — contact [contact@manavportfolio.in](mailto:contact@manavportfolio.in) first.

> Designed and built by [Manav Tyagi](https://manavportfolio.in).
>
> **Skills:** managed from the central book [`MP-Design-Rull-Book`](https://github.com/Manav9495/MP-Design-Rull-Book) — the source of truth for every skill. Don't edit `skills/` here; update the book and run `node scripts/sync-skills.mjs --apply WalloraApp`.

![Wallora app opening](screenshots/intro.png)

![Explore feed](screenshots/home.png)

![Wallpaper detail](screenshots/detail.png)

![Categories](screenshots/categories.png)

Sized for **iPhone 17 Pro (402 × 874)**. On desktop/tablet browsers the app is presented inside a device frame (bezel, side buttons, status bar + Dynamic Island); on a real phone it runs full screen with no frame.

The mobile web app for [Wallora](../Wallora/) — the same wallpaper collection, the same dark Liquid Glass world and the same **LightTunnel opening**, rebuilt around app navigation: five bottom tabs, stacked screens with back handling, sheets and toasts. It runs in any modern iOS/Android browser today and can be **installed to the home screen** (Add to Home Screen / Install app) with its own icon, standalone display and an offline app shell.

## Run it

```bash
cd "/Users/manavtyagi/Documents/Manav Folder/Projects"
python3 -m http.server 8000
```

- App: http://localhost:8000/WalloraApp/
- Website: http://localhost:8000/Wallora/

Serving the parent `Projects` folder keeps the app and the website on the same origin, so accounts, likes and the session (`wallora-users`, `wallora-session`, `wallora-likes`) are shared between them. Serving just this folder also works.

On a phone on the same network, open the app URL in Safari/Chrome and use **Add to Home Screen** (iOS Safari) or **Install app** (Android Chrome). HTTPS is required for install prompts/service workers in production (localhost counts as secure).

## Features

- **Opening** — the LightTunnel glass stage from the website fills the screen, then recedes into the full-app backdrop and the feed opens (automatically after a beat, or on tap/scroll/key). It reappears on every refresh. The same animated WebGL backdrop stays behind every screen, with the light-tunnel CSS fallback when WebGL is unavailable.
- **Explore** — masonry wallpaper feed with category chips and counts, live search, orientation filter, sorting (Featured / A–Z / Z–A / Random), shuffle and clear filters. Tapping a pin opens its detail screen.
- **Wallpaper detail** — full-screen preview with blurred backdrop, prev/next arrows, swipe navigation and a counter; category, title, author, like count and views, tags, resolution/format/license specs, follow, share (Web Share or clipboard), related wallpapers and a like button. Saving is free with an account; guests get the auth-gate sheet.
- **Categories** — all twelve collections as photo cards with counts; tapping one filters Explore.
- **Search** — a dedicated screen with live results across titles and categories, popular-category chips and an empty state.
- **Saved** — every wallpaper you liked, on this device (likes work without an account, like on the website).
- **Profile** — demo login / sign-up / password reset with the website's validation rules and a password-strength meter. Signed in: your stats, my uploads, liked wallpapers, upload flow, install app, about/credits and log out.
- **Upload** — title, category, image file with preview, storage meter and publish. Uploads go to IndexedDB and appear in the feed, saved grid and profile immediately; each upload can be renamed, recategorised or deleted from its edit sheet.
- **Rules carried over from the website** — dashboard only after login (the Profile tab shows auth, never a guest dashboard), downloads need an account, guests get the auth-gate sheet on a 12-minute timer, and everything is dark-only.
- **App navigation** — floating glass bottom tab bar (Explore · Browse · Search · Saved · Profile), tab-rooted stacks with browser back support, scroll restoration, bottom sheets, toasts, safe-area padding and an installable PWA shell.

## Files

| File | Owns |
| --- | --- |
| `index.html` | The app shell: device frame, status bar, header, all screens, tab bar, sheets, intro, toast |
| `css/app.css` | Tokens (shared with the website) and every style: shell, intro, feed, detail, profile/auth, upload, tab bar, sheets, device frame |
| `js/app.js` | Tab router + stack, feed/search/filters, detail viewer, likes, auth, uploads, auth gate, install prompt |
| `js/data.js` / `js/image-meta.js` / `js/store.js` | Catalogue, image dimensions, browser storage (copied from the website so the two stay compatible) |
| `js/light-tunnel.js` | The LightTunnel WebGL backdrop (same file as the website) |
| `assets` | Symlink to `../Wallora/assets` — the app shares the website's wallpaper and thumbnail library instead of duplicating 89 MB |
| `manifest.webmanifest` / `sw.js` / `icons/` | Installability: standalone display, app-shell offline cache with runtime image caching, home-screen icons |
| `skills/` / `skills-lock.json` | 64 installed rule-book skills from MP-Design-Rull-Book (managed copies — see Skills below) |
| `screenshots/` | README screenshots |

## Skills

64 skills are installed in `./skills/`, copied from [Manav9495/MP-Design-Rull-Book](https://github.com/Manav9495/MP-Design-Rull-Book) (63 on GitHub, plus the local-only `react-bits`) with `skills-lock.json` kept for provenance: the `21st-*` family, `apple-design`, `astryx`, `hallmark`, `unslop`, `gravitas`, `hairline-*`, `light-tunnel`, `prism`, `folder-structure` and the `seo-*` family. Load any by mentioning `@<id>` in a prompt (e.g. `@apple-design review this screen`, `@gravitas`). To refresh, run `node scripts/sync-skills.mjs --apply WalloraApp` from the book (or `--check` to see drift). Project rules live in `AGENTS.md`.

## Notes

- Demo only: accounts, likes and uploads never leave this browser. There is no server, no real authentication and no payments.
- The wallpaper library is shared with the website through the `assets` symlink, so keep the `Wallora` and `WalloraApp` folders side by side (or copy `Wallora/assets` in if you move the app).
- After CSS/JS changes, bump `CACHE` in `sw.js` so installed copies pick them up.

## Deploy (Cloudflare Workers)

Worker name `walloraapp`, config in `wrangler.jsonc` (static assets from the repo root, `.assetsignore` keeps `skills/`, `screenshots/` and other repo-only files out of the upload).

`assets` is a symlink to `../Wallora/assets` for local dev, and that sibling folder doesn't exist on Cloudflare. So `wrangler.jsonc` wires `build.command` to `scripts/prepare-assets.sh`: plain `npx wrangler deploy` runs it first, and it copies Wallora's assets in (from `WALLORA_ASSETS_SRC`, or a shallow clone of the public `Wallora` repo) only when the symlink doesn't resolve. Locally it is a no-op and the symlink stays.

```bash
npx wrangler deploy           # deploy (assets materialized automatically)
npx wrangler deploy --dry-run # check only
```

## Going native later

This codebase is the fastest path to store apps: wrap it with **Capacitor** (`npx cap add ios/android`) and ship the same screens, or rebuild the screens in React Native/Flutter against a real backend (auth, storage, uploads) when one exists.

## Licences

This repository is **mixed-license and source-available** - it is not open source.
The root [`LICENSE`](LICENSE) is the primary project licence (PolyForm Noncommercial 1.0.0); other Manav
Portfolio licences apply only to the content types described below, and
third-party material always keeps its original licence.

| Licence | How it applies to this project | Details |
| --- | --- | --- |
| ManavPortfolio Proprietary | Screens, flows, branding and copy in this repository are Manav Portfolio property. Educational and inspirational viewing is welcome; copying, redistribution or commercial reuse requires prior written permission. | [licensing-proprietary](https://manavportfolio.in/licensing-proprietary.html) |
| PolyForm Noncommercial | The website/application code in this repository may be run, copied and modified for noncommercial purposes. Commercial use requires prior written permission. | [licensing-polyform](https://manavportfolio.in/licensing-polyform.html) |
| CC BY-NC 4.0 | Applies to Manav Tyagi's original skill instructions and prompt collections; imported third-party skills keep their own licences (see THIRD-PARTY-NOTICES.md). | [licensing-cc-by-nc](https://manavportfolio.in/licensing-cc-by-nc.html) |
| CC BY-NC-ND 4.0 | Reference only — applies to original illustrations if any are added to this repository. | [licensing-cc-by-nc-nd](https://manavportfolio.in/licensing-cc-by-nc-nd.html) |

- Imported skills, libraries, fonts, icons and images keep their upstream licences
  and attribution - see [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
- Skills are synced from the central
  [Manav Design Rule Book](https://github.com/Manav9495/MP-Design-Rull-Book);
  see [`RULE-BOOK.md`](RULE-BOOK.md).

For licensing or collaboration enquiries, write to
[contact@manavportfolio.in](mailto:contact@manavportfolio.in).

Copyright (c) 2026 Manav Tyagi · [manavportfolio.in](https://manavportfolio.in) · contact@manavportfolio.in

