# AMETHYST — Official Website

> **Cause with us you live the future.**

Official website for **AMETHYST**, a technology and innovation studio, and its first
product **Amethyst Ecos**. This is a separate, independent project from the
Amethyst Ecos Flutter application and shares no code with it.

---

## 1. Project overview

- Establishes AMETHYST as a premium technology and innovation studio.
- Introduces **Amethyst Ecos** as the first product: a local-first, multi-device
  experience for messaging and file sharing on Android, Windows and Linux.
- Uses original brand assets (gem symbol, wordmark, Ecos product mark, favicon).
- Uses editable data files for founders, products, releases, docs and contact
  details, so the founders can replace placeholders without touching components.
- Is honest by design: no fake downloads, no invented founder data, no fake
  testimonials, no fake screenshots, and no contact form that pretends to send.

## 2. Technology stack and reasoning

| Choice | Why |
| --- | --- |
| **Astro 5** (`output: 'static'`) | Multi-page site with SEO-friendly static HTML, near-zero JavaScript by default, and selective hydration for interactive parts. A better fit than a full SPA or Next.js for a mostly editorial site with a few interactive islands. |
| **React 19 islands** (`@astrojs/react`) | Only interactive parts ship JavaScript: cursor, 3D gem, download hub, contact form, product demo. |
| **Tailwind CSS v4** (`@tailwindcss/vite`) | Fast utility styling plus CSS-variable design tokens for the dark / light / royal / warm section themes. |
| **Motion-capable CSS + small vanilla scripts** | Scroll reveals, hero word animation, marquee, page transitions and accordions are CSS/IntersectionObserver-based to stay light on low-end devices. |
| **Three.js** (dynamic import) | One selective 3D centrepiece (the amethyst gem) on the homepage. Loaded only on desktop-class screens, only when visible, and paused off-screen. Mobile gets a static SVG gem and never loads Three.js. |
| **Astro ClientRouter** | Animated client-side page transitions with a full-page fallback. |
| **Lucide-style inline SVG icons** | Icons are inlined where needed; no icon font or large icon bundle is required. |
| **Fontsource variable fonts** | Space Grotesk (display) and Inter (body) are self-hosted; no external font requests. |
| **Vitest + Puppeteer (system Chrome)** | Unit tests for OS detection and release helpers, plus a real-browser smoke test against the production build. |
| **ESLint 9 + `astro check`** | Linting and TypeScript checking. |

## 3. Packages installed

Runtime dependencies:

- `astro` ^5.5, `@astrojs/react` ^4.2, `@astrojs/sitemap` ^3.2
- `react` ^19, `react-dom` ^19
- `three` ^0.174 (lazy-loaded chunk, never in the initial page bundle)
- `lucide-react` ^0.475
- `@fontsource-variable/space-grotesk`, `@fontsource-variable/inter`
- `motion` ^12 (installed for future use; current animations are CSS/IntersectionObserver based to keep bundles small)

Dev dependencies:

- `tailwindcss` ^4, `@tailwindcss/vite` ^4
- `typescript` ^5.8, `@astrojs/check` ^0.9
- `eslint` ^9, `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro`, `globals`
- `vitest` ^3
- `puppeteer-core` (uses the system Chrome; no browser download)
- `@types/react`, `@types/react-dom`, `@types/three`

The lockfile is `package-lock.json` (npm 10).

## 4. Installation

Requirements: Node.js 20+ (tested on Node 22) and npm.

```bash
npm install
cp .env.example .env   # optional: set SITE_URL and PUBLIC_CONTACT_EMAIL
```

## 5. Development commands

```bash
npm run dev       # start the dev server at http://localhost:4321
npm run check     # astro check (TypeScript + Astro diagnostics)
npm run lint      # ESLint
npm run test      # Vitest unit tests
npm run build     # production build into dist/
npm run preview   # preview the production build at http://localhost:4321
```

Browser smoke test (uses the system Chrome at `/usr/bin/google-chrome`, or set
`CHROME_PATH`):

```bash
npm run build
npm run preview -- --port 4321            # in one terminal
BASE_URL=http://localhost:4321 npm run test:e2e   # in another terminal
```

`test:e2e` checks every route at desktop and mobile widths, internal links,
404 status, the 3D canvas, mobile menu, client-side navigation, download-page
OS recommendation and manual selection, contact form behaviour, the Ecos demo,
reduced-motion behaviour, and that mobile never loads Three.js. Screenshots are
written to `tests/screenshots/` (ignored by git).

## 6. Production build

```bash
SITE_URL=https://amethyst.anofficialamethyst.workers.dev npm run build
npm run preview
```

Production uses Cloudflare Workers Static Assets with the existing Worker
`amethyst`. See `docs/CLOUDFLARE-DEPLOYMENT.md` for the Wrangler config,
commands and verification steps.

The build outputs static files to `dist/` (17 routes including `404.html`,
`sitemap-index.xml`, and `robots.txt`). There is no server runtime to deploy.

## 7. Project structure

```
├── astro.config.mjs          # Astro config (site URL from SITE_URL env)
├── eslint.config.js          # ESLint flat config
├── vitest.config.ts          # Unit test config
├── .env.example              # SITE_URL, PUBLIC_CONTACT_EMAIL
├── .github/workflows/ci.yml  # CI: check, lint, test, build
├── public/
│   ├── favicon.svg
│   └── images/
│       ├── og-placeholder.png   # 1200×630 social image placeholder
│       ├── founders/            # put real founder portraits here
│       ├── ecos/                # put real app screenshots here
│       └── README.md            # image replacement notes
├── src/
│   ├── assets/brand/         # editable SVG identity: symbol, wordmarks, Ecos mark
│   ├── components/
│   │   ├── Header.astro      # sticky header, scroll progress, mobile menu
│   │   ├── Footer.astro
│   │   ├── Logo.astro        # inline brand lockups (full / symbol / ecos)
│   │   ├── PageHero.astro    # shared inner-page hero
│   │   ├── SectionHeading.astro
│   │   ├── FounderCard.astro # founder profile card (photo + monogram placeholder)
│   │   ├── ProductCard.astro # reusable product showcase card
│   │   ├── CtaBand.astro
│   │   ├── Cursor.tsx        # desktop-only custom cursor (client:idle)
│   │   ├── GemScene.tsx      # lazy Three.js gem + SVG fallback (client:visible)
│   │   ├── DownloadsClient.tsx # OS detection, platform tabs, release cards
│   │   ├── ContactForm.tsx   # validates, composes message, honest "not sent" state
│   │   └── EcosDemo.tsx      # labelled interactive browser simulation
│   ├── data/                 # ← EDIT CONTENT HERE
│   │   ├── site.ts           # brand text, navigation, footer, social links
│   │   ├── founders.ts       # two editable founder profiles (placeholders)
│   │   ├── products.ts       # product catalogue (Amethyst Ecos + future products)
│   │   ├── releases.ts       # download release metadata (currently empty)
│   │   ├── docs.ts           # documentation pages and blocks
│   │   ├── technology.ts     # technology pillars and editorial entries
│   │   └── contact.ts        # contact topics and optional inbox addresses
│   ├── layouts/
│   │   ├── BaseLayout.astro  # head/SEO/OG, header, footer, global scripts
│   │   └── DocsLayout.astro  # docs sidebar, prev/next navigation
│   ├── lib/os.ts             # OS detection helper
│   ├── pages/
│   │   ├── index.astro       # Home — /
│   │   ├── about.astro       # About — /about
│   │   ├── products/index.astro           # Products — /products
│   │   ├── products/amethyst-ecos.astro   # Amethyst Ecos — /products/amethyst-ecos
│   │   ├── technology.astro  # Technology & Innovation — /technology
│   │   ├── downloads.astro   # Download hub — /downloads
│   │   ├── docs/index.astro  # Docs overview — /docs
│   │   ├── docs/[slug].astro # Docs pages — /docs/<slug>
│   │   ├── contact.astro     # Contact — /contact
│   │   ├── 404.astro         # Branded 404
│   │   └── robots.txt.ts     # robots.txt using SITE_URL
│   └── styles/global.css     # design tokens, section themes, components, animations
├── tests/
│   ├── os.test.ts            # Vitest: OS detection
│   ├── releases.test.ts      # Vitest: release helpers
│   └── e2e.mjs               # Puppeteer smoke test
└── docs/ASSET_GUIDE.md       # asset & content replacement guide
```

## 8. Asset replacement guide

Full details are in [`docs/ASSET_GUIDE.md`](docs/ASSET_GUIDE.md). Quick map:

| What | Where to edit |
| --- | --- |
| Logo, symbol, favicon, Ecos product mark | `src/components/Logo.astro`, `src/assets/brand/*.svg`, `public/favicon.svg` |
| Founder names, roles, bios, photos, links | `src/data/founders.ts` (+ photos in `public/images/founders/`) |
| Product text, features, screenshots | `src/data/products.ts` (+ screenshots in `public/images/ecos/`) |
| Download versions, files, checksums, URLs | `src/data/releases.ts` |
| Documentation pages and steps | `src/data/docs.ts` |
| Technology notes | `src/data/technology.ts` |
| Contact topics and inbox addresses | `src/data/contact.ts` / `.env` |
| Social and repository links | `src/data/site.ts` (`socials`, `releasesRepoUrl`) |
| Domain, canonical URLs, sitemap | `SITE_URL` in `.env` |
| Social sharing image | `public/images/og-placeholder.png` |

## 9. Founder profile editing

Edit `src/data/founders.ts`. Each profile has `name`, `role`, `bio`, `photo`,
`monogram`, `accent`, `links`, and `placeholder`.

To add a real photo: place it in `public/images/founders/`, set `photo` to
`/images/founders/<file>`, and set `placeholder` to `false`. The card switches
from the monogram placeholder to the photo and hides the "Placeholder profile"
badge. Leave `links` empty unless the URLs are real.

## 10. Product management

Products live in `src/data/products.ts`. **Amethyst Ecos** is the first entry and
the only product currently listed. To add a future product:

1. Add an entry with a unique `slug`, name, status, description, platforms and
   features.
2. It automatically appears on `/products` via the shared `ProductCard`.
3. For a dedicated page, create `src/pages/products/<slug>.astro` using the
   Amethyst Ecos page as a template.

Do not invent unannounced products.

## 11. Download configuration

`src/data/releases.ts` holds an empty `releases` array. While it is empty the
download page shows an honest "Upcoming release" state and no download links.

When a real release exists, add an entry:

```ts
export const releases: Release[] = [
  {
    version: '1.0.0',
    releaseDate: '2027-01-15',
    notes: ['First public release.'],
    assets: [
      {
        platform: 'windows',            // 'android' | 'windows' | 'linux'
        architecture: 'x64',
        fileName: 'Amethyst.Ecos-1.0.0-windows-x64.exe',
        fileSizeBytes: 48234496,
        url: 'https://github.com/<org>/<repo>/releases/download/v1.0.0/<file>',
        sha256: '<64 hex characters>',
        systemRequirements: ['Windows 10 or newer'],
      },
    ],
  },
];
```

The page shows only assets with an `https://` URL. It renders version, release
date, platform, architecture, file size, system requirements, release notes,
SHA-256 checksum and the official link. The visitor always confirms the
platform and clicks the file; nothing downloads automatically.

OS detection uses the browser user agent and only recommends a platform. The
distribution channels list (GitHub Releases now; Play Store, Microsoft Store and
Linux packages later) is in the same file.

## 12. Documentation management

Each entry in `src/data/docs.ts` becomes a page at `/docs/<slug>` and appears in
the sidebar and on `/docs`. Blocks available: `paragraph`, `steps`, `list`,
`faq`, `note`. Mark a block with `placeholder: true` to show the "not yet
verified" badge. Remove the flag only after the step has been tested.

## 13. SEO, performance and accessibility

- Per-page `<title>`, meta description, canonical URL, Open Graph and Twitter
  card tags, and Organization JSON-LD in `src/layouts/BaseLayout.astro`.
- `sitemap-index.xml` is generated by `@astrojs/sitemap`; `robots.txt` is
  generated from `SITE_URL`. The production default is
  `https://amethyst.anofficialamethyst.workers.dev`, and `SITE_URL` can override it.
- Semantic landmarks, one `h1` per page, skip link, visible focus rings,
  keyboard-operable menu (Escape closes it), `aria-*` states on tabs, accordion
  and form fields, and labelled forms.
- `prefers-reduced-motion` disables the custom cursor, scroll reveals, hero word
  animation and the 3D gem rotation, and shows all content immediately.
- Three.js is a separate ~177 kB gzip chunk, loaded only on desktop after the
  browser is idle, and rendering pauses when the canvas is off-screen or the tab
  is hidden. Pixel ratio is capped at 1.5.
- No analytics, no tracking, no backend, no third-party requests, no secrets in
  the client.

## 14. Deployment

The site is fully static and deploys to the existing Cloudflare Worker
`amethyst` at `https://amethyst.anofficialamethyst.workers.dev`.

1. `wrangler.jsonc` configures Worker `amethyst` with static assets from
   `./dist`, `workers_dev: true`, and `404-page` handling for the custom 404.
2. `SITE_URL` defaults to `https://amethyst.anofficialamethyst.workers.dev`
   (priority: process env, `.env`, production URL). This updates canonical
   URLs, Open Graph URLs, `robots.txt` and the sitemap.
3. Cloudflare Workers Builds runs `npm run build` and `npx wrangler deploy`
   automatically on a push to `main` (existing GitHub connection).
4. `.github/workflows/ci.yml` runs `check`, `lint`, `test` and `build` on every
   push and pull request. It is a CI workflow, not the deployment pipeline.

See `docs/CLOUDFLARE-DEPLOYMENT.md` for full details.

## 15. Current placeholders

| Item | Placeholder shown | Replace by |
| --- | --- | --- |
| Founder One / Founder Two | Names "Founder One"/"Founder Two", role "Co-founder", generic bio, monogram F1/F2, "Placeholder profile" badge | `src/data/founders.ts` + `public/images/founders/` |
| Brand identity | Original gem symbol, wordmark, favicon and Ecos mark created for this build | `src/assets/brand/*.svg`, `src/components/Logo.astro`, `public/favicon.svg` |
| Social sharing image | `public/images/og-placeholder.png` (generated branded graphic) | `public/images/og-placeholder.png` or `ogImage` in `BaseLayout.astro` |
| Amethyst Ecos screenshots | Three labelled "Screenshot placeholder" frames | real captures in `public/images/ecos/` + `screenshots` in `src/data/products.ts` |
| Amethyst Ecos product visual | Labelled "Product visual placeholder" card | real product artwork / capture |
| Amethyst Ecos demo | Browser simulation labelled "Interactive concept preview — not an application capture" | keep as an interactive demo, or replace with real screen recording |
| Downloads | Empty `releases` array → "Upcoming release" states | `src/data/releases.ts` |
| Documentation | Planned steps marked as placeholders | `src/data/docs.ts` |
| Contact inboxes | No addresses; form shows "not sent" | `PUBLIC_CONTACT_EMAIL` in `.env` or `src/data/contact.ts` |
| Social / repository links | Hidden (arrays empty) | `src/data/site.ts` |
| Production domain | `https://amethyst.anofficialamethyst.workers.dev` (production default) | `SITE_URL` in the build environment or `.env` if it changes |
| Legal pages (privacy, terms) | Not created; no fabricated policies | add real pages when approved |

## 16. Outstanding items

- Real founder details, brand revisions, product screenshots, release metadata,
  official contact addresses, social links, domain, hosting and approved legal
  text are still needed from the founders.
- Amethyst Ecos feature descriptions are the planned scope and are labelled as
  not yet verified; update them after release verification.
- The reference site `https://takeyouforward.org/` could not be fetched during
  the build, so only `https://fitletic.fun/` was reviewed for visual and motion
  inspiration. No content, layout, assets or code was copied from it.
- Custom cursor cannot be checked in headless Chrome (it reports no fine
  pointer); it was verified by code path and is disabled for touch devices.
- The real contact backend, store listings and auto-updating release feed are
  intentionally not implemented yet.
