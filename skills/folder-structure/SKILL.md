---
name: Folder Structure
license: © Manav Tyagi. All rights reserved.
description: Set up, copy or audit the folder structure (folder format / layout) for a new project — static website, landing page, portfolio, e-commerce storefront, web app / PWA, or dashboard / admin SPA. Use when starting a project from scratch, scaffolding folders, reorganizing a messy repo, or deciding where new pages, styles, scripts, components, data and assets belong.
---

# Folder Structure

The standard folder formats for new projects in this book. When working inside
the rule book, copy the matching ready-made skeleton from `templates/` at the
book root — this skill is the portable version of those templates, so the same
layout can be recreated in any repo, with or without the book.

## Ownership

Created and maintained by **Manav Tyagi** for the Manav-Design-Rull-Book —
canonical copy `skills/folder-structure/`, registered `sourceType: "local"`
in `skills-lock.json`. The six formats are distilled from Manav's own
projects (Ayushi, PulseCare, Wallora, Momentra, PulseCareApp, worknest-app,
TASKFLOW AI and manavportfolio.in) and sync out from this book like every
other skill. © Manav Tyagi. All rights reserved.

## Choose the format first

| Project type | Template in the book | Based on | Reference |
|---|---|---|---|
| Multi-page company / clinic / business website (HTML/CSS/JS) | `templates/website-static/` | Ayushi, PulseCare, Wallora | `references/formats.md` |
| One-page product, event or campaign page | `templates/landing-page/` | Momentra-style sections | `references/formats.md` |
| Personal portfolio with case studies | `templates/portfolio/` | manavportfolio.in | `references/formats.md` |
| Storefront: catalogue, product, cart, checkout | `templates/ecommerce/` | — | `references/formats.md` |
| Installable mobile web app / PWA (no build step) | `templates/web-app-pwa/` | PulseCareApp, worknest-app | `references/formats.md` |
| Admin dashboard / workspace SPA (React + Vite + TS) | `templates/dashboard-admin/` | TASKFLOW AI | `references/formats.md` |

## Workflow

1. **Identify the type** from the table above. If the repo already exists,
   mirror its current format — do not restructure a live project wholesale
   unless asked.
2. **Copy the template** (inside the book) or recreate the tree from
   `references/formats.md` (anywhere else), keeping a `.gitkeep` in every
   leaf folder so git tracks the skeleton.
3. **Rename and initialize**: folder becomes the project name, `git init`
   inside it, replace the placeholder `index.html` (and `main.js` /
   `style.css` / `App.tsx` where present).
4. **Add skills from the book**, never by hand — in the book:
   `node scripts/sync-skills.mjs --apply <ProjectName>`.
5. **Verify wiring before building features**: relative asset paths,
   `manifest.webmanifest` + `sw.js` scope for PWAs, `_redirects`, `robots.txt`
   and `sitemap.xml` for deployable sites.
6. **Commit the skeleton separately**, before feature work, so the layout
   history stays clean.

## Universal rules (every format)

- **Entry point at the root**: `index.html` (static/PWA) or `index.html` +
  `src/main.tsx` (Vite apps). Nothing reads the app from a subfolder.
- **Styles split three ways**: `common.css` (tokens + shared base) →
  `components/` (reusable UI) → `pages/` (page-only CSS). Page CSS never goes
  in `common.css`.
- **Scripts split by role**: `main.js`/`app.js` boots the shell;
  `components/` hold reusable widgets; `pages/` or `screens/` hold per-page
  logic; `services/` own API/storage/auth calls; `store/` owns client state.
- **Assets grouped by kind, then by area**: `assets/images/`, `assets/icons/`,
  `assets/fonts/` — never one flat dumping folder, never mixed casing
  (`images/` vs `Images/`) inside a new project. Match an existing project's
  casing instead of renaming its folders.
- **Repeated chrome lives in `partials/`** (header/footer) on static sites;
  layout components (`components/layout/`) in React apps.
- **Data is a layer, not markup**: catalogues and records live in `data/`
  (e.g. `products.js`), pages render them.
- **`public/` is only for files that must keep their URL** (favicon,
  `robots.txt`) in Vite apps; everything imported goes in `src/assets/`.
- **Keep depth ≤ 3–4 levels.** If a path needs more, the grouping is wrong.
- **Names**: kebab-case for new static files/folders; match the stack's
  convention in React (`PascalCase` components/pages, `camelCase` hooks/services).
- **Never hand-edit copied `skills/` or commit `node_modules/`** — skills sync
  from the book, dependencies install from the lockfile.

## Where does a new file go?

| New file | Folder |
|---|---|
| Shared tokens/base styles | `css/common.css` |
| Reusable component styles | `css/components/` |
| Page-only styles | `css/pages/` |
| Shared widget script | `js/components/` |
| Page script | `js/pages/` (static) · `js/screens/` (PWA) |
| API / storage / auth calls | `js/services/` (PWA) · `src/services/` (React) |
| Client state | `js/store/` · `src/store/` |
| Shared hooks | `src/hooks/` |
| UI primitives (Button, Dialog…) | `src/components/ui/` |
| Sidebar/topbar/shell | `src/components/layout/` |
| Chart / table wrappers | `src/components/charts/`, `src/components/tables/` |
| Route screens | `src/pages/` (thin: assemble, never fetch raw) |
| Catalogue / records | `data/` |
| Header/footer markup | `partials/` |
| Photos & illustrations | `assets/images/` |
| Icons & logos | `assets/icons/` |
| Fonts | `assets/fonts/` |
| Legal pages | `legal/` |

## Dashboard rule of thumb

A **page assembles components; it never owns raw API calls** — those live in
`services/`, state in `store/`, reusable logic in `hooks/`. Primitives in
`components/ui/` stay dependency-free of pages and services. Types shared
across domains live in `types/`; page-local types stay in the page.

## Anti-patterns

- One flat `css/` or root folder with dozens of page files mixed in.
- Page CSS copied into `common.css` "for now" — it never leaves.
- Components importing pages (dependency direction is pages → components).
- Fetching inside pages/components instead of a service layer.
- Deep nesting (`src/a/b/c/d/`) or the same folder restated at two levels.
- Renaming an existing project's folders (breaks links, `_redirects`, sitemap).
- Hand-copying skill folders or editing synced copies.

## References

- `references/formats.md` — the six folder trees (website, landing page,
  portfolio, e-commerce, web app/PWA, dashboard), copy commands, and the
  deploy files each format needs.
