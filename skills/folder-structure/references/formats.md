# Folder formats

The six standard layouts. Inside the rule book, copy the skeleton from
`templates/<name>/` instead of recreating it by hand; outside the book,
recreate the tree below (add a `.gitkeep` to every leaf folder).

```bash
# from the ManavPortfolio-Design-Rull-Book folder
cp -R templates/<name> "/Users/manavtyagi/Documents/Manav Folder/Projects/<ProjectName>"
```

## 1. Static website — `templates/website-static/`

Multi-page company / clinic / business site in plain HTML/CSS/JS.
Based on Ayushi, PulseCare and Wallora.

```
<project>/
├── index.html            # home page
├── pages/                # about, services, contact, …
├── partials/             # shared header/footer markup
├── legal/                # privacy-policy, terms, …
├── css/
│   ├── common.css        # tokens + shared base
│   ├── components/       # reusable component styles
│   └── pages/            # page-only styles
├── js/
│   ├── main.js           # boot + shared behaviour
│   └── components/       # reusable widgets
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
├── robots.txt
└── sitemap.xml           # regenerate on deploy
```

Add `_redirects` (Cloudflare/Netlify) when the site deploys.

## 2. Landing page — `templates/landing-page/`

One-page product, event or campaign page. Sections are individual files so
they can be reordered or reused.

```
<project>/
├── index.html
├── sections/             # hero, features, pricing, faq, …
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   └── components/
└── assets/
    ├── images/
    └── fonts/
```

## 3. Portfolio — `templates/portfolio/`

Personal portfolio with case studies. Based on manavportfolio.in.

```
<project>/
├── index.html
├── case-study/           # one page/folder per case study
├── partials/             # shared header/footer markup
├── css/
│   ├── common.css
│   ├── components/
│   └── pages/
├── js/
│   ├── main.js
│   └── components/
└── assets/
    ├── images/
    ├── icons/
    └── fonts/
```

## 4. E-commerce — `templates/ecommerce/`

Storefront: catalogue, product, cart and checkout. The catalogue is data,
rendered by pages — never hard-coded into markup.

```
<project>/
├── index.html
├── pages/                # shop, product, cart, checkout, …
├── partials/             # shared header/footer markup
├── data/
│   └── products.js       # catalogue source of truth
├── css/
│   ├── common.css
│   └── components/
├── js/
│   ├── main.js
│   └── components/
└── assets/
    ├── images/           # product photography
    ├── icons/
    └── fonts/
```

## 5. Web app / PWA — `templates/web-app-pwa/`

Installable mobile web app with no build step. Based on PulseCareApp and
worknest-app.

```
<project>/
├── index.html            # app shell
├── offline.html          # service-worker fallback page
├── manifest.webmanifest  # name, theme, icon set
├── sw.js                 # service worker (cache + offline)
├── css/
│   └── style.css
├── js/
│   ├── app.js            # shell boot + screen router
│   ├── components/       # sheets, cards, app widgets
│   ├── screens/          # one folder/file per screen
│   ├── services/         # api, storage, auth
│   ├── store/            # client state
│   └── utils/
└── assets/
    ├── icons/            # 192 / 512 / maskable app icons
    └── images/
```

Verify the manifest icon paths and the service-worker scope match the
deployed URL before shipping.

## 6. Dashboard / admin — `templates/dashboard-admin/`

Admin dashboard or workspace SPA in React + TypeScript + Vite + Tailwind.
Based on TASKFLOW AI. Folder format only — scaffold Vite into the structure
(`npm create vite@latest . -- --template react-ts`) or reshape an existing
dashboard repo into it.

```
<project>/
├── index.html            # Vite entry (title, meta, root div)
├── public/               # favicon, robots.txt, files served as-is
└── src/
    ├── main.tsx          # app boot: router, providers, global styles
    ├── App.tsx           # route table and shell assembly
    ├── pages/            # one file per route screen
    ├── components/
    │   ├── ui/           # primitives: Button, Input, Dialog, Tabs, …
    │   ├── layout/       # Sidebar, Topbar, Shell, Breadcrumbs
    │   ├── charts/       # chart wrappers, one per chart type
    │   └── tables/       # DataTable, pagination, column helpers
    ├── hooks/            # use*.ts hooks
    ├── store/            # client state, sliced per domain
    ├── services/         # apiClient + one service per resource
    ├── utils/            # formatters, cn(), dates, constants
    ├── types/            # shared types and API contracts
    └── assets/           # images and fonts imported by components
```

Rules: a page assembles components and never owns raw API calls (those live
in `services/`); primitives stay dependency-free of pages and services;
cross-domain types live in `types/`, page-local types stay in the page.
