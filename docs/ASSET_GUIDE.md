# Asset and content replacement guide

Everything on the AMETHYST website is editable without rewriting components.
This guide lists each placeholder, where it lives, and how to replace it.

No fabricated content is used. Keep it that way when you edit.

---

## 1. Brand identity

| Asset | File | Notes |
| --- | --- | --- |
| Gem symbol | `src/assets/brand/logo-symbol.svg` | Original faceted amethyst gem. |
| Light wordmark (for dark backgrounds) | `src/assets/brand/logo-wordmark-light.svg` | Editable SVG text using Space Grotesk. |
| Dark wordmark (for light backgrounds) | `src/assets/brand/logo-wordmark-dark.svg` | Editable SVG text. |
| Amethyst Ecos product mark | `src/assets/brand/logo-ecos.svg` | Gem inside two linked orbits. |
| Favicon | `public/favicon.svg` | Gem on a dark rounded square. |
| Inline header / footer / card logo | `src/components/Logo.astro` | Inline SVG + text used across the site. If the approved logo changes, update the SVG paths here and in `src/assets/brand/`. |

The logo is tested on dark sections, light sections and at small sizes (header,
footer, 404, favicon). Keep the symbol simple so it stays readable at 16–32 px.

Brand tokens (colors, fonts, section themes) live at the top of
`src/styles/global.css`.

## 2. Founder profiles

File: `src/data/founders.ts`. Photos: `public/images/founders/`.

For each founder:

1. Set `name`, `role`, and `bio` to the real, approved text.
2. Add a portrait (square or 4:5, compressed) to `public/images/founders/`.
3. Set `photo` to `/images/founders/<file-name>`.
4. Optionally set `links` to real URLs only.
5. Set `placeholder: false` when the profile is real.

If `photo` is empty, the card shows an editable monogram on a hatched placeholder
background. Nothing is invented.

## 3. Amethyst Ecos screenshots and visual

File: `src/data/products.ts`.

- **Hero visual**: the labelled "Product visual placeholder" card is in
  `src/pages/products/amethyst-ecos.astro`. Replace it with real product
  artwork or a real capture when supplied, and keep the "Scope note" banner
  until features are verified.
- **Screenshots**: each item in `screenshots` has `title`, `caption` and `src`.
  Put real captures in `public/images/ecos/` and set `src` to
  `/images/ecos/<file>`. Empty `src` shows a clearly labelled placeholder frame.
  Use the real aspect ratio of your captures (the frame defaults to 3:4 on
  desktop).
- **Feature copy**: the `features` array is the planned scope. Update the
  descriptions after release verification and set `featuresArePlanned: false`
  when the copy is confirmed. The scope-note banner can then be removed from the
  product page.

## 4. Interactive product demo

`src/components/EcosDemo.tsx` is a browser-only simulation. It is labelled
"Interactive concept preview — not an application capture" on the page and in
the UI. To replace it with a real recording, swap the `<EcosDemo client:visible />`
block in `src/pages/products/amethyst-ecos.astro` for a video element with
`poster`, `controls`, `playsinline` and `preload="metadata"`, and host the
recording in `public/media/`.

## 5. Downloads and release metadata

File: `src/data/releases.ts`.

Add real releases to the `releases` array (see README section 11). The page only
displays assets that have an official `https://` URL. Never add placeholder
hashes, fake versions or example links to the real array.

Distribution channels (GitHub Releases, Google Play, Microsoft Store, Linux
packages) are listed in `distributionChannels` in the same file.

Official repository link: set `releasesRepoUrl` in `src/data/site.ts`.

## 6. Documentation

File: `src/data/docs.ts`.

Each entry is a page at `/docs/<slug>`. Block types: `paragraph`, `steps`,
`list`, `faq`, `note`. Use `placeholder: true` until a step has been verified;
the page then shows a "not yet verified" badge. To add a guide, add a new entry
with a unique `slug` and `order`; no other file needs to change.

## 7. Contact

- Official inbox per topic: `contactEmails` in `src/data/contact.ts`.
- Single public inbox: `PUBLIC_CONTACT_EMAIL` in `.env`.
- When an address exists for a topic, the contact form offers a `mailto:` link
  with the composed message. Until then it states clearly that the message was
  not sent.
- There is no contact backend. If one is added later, keep the honest states.

## 8. Social and repository links

File: `src/data/site.ts`, `socials` array. Add an entry only with a real URL:

```ts
{ label: 'GitHub', url: 'https://github.com/<official-org>', icon: 'github' }
```

Supported icons: `github`, `x`, `linkedin`, `instagram`. Empty array hides the
row in the footer.

## 9. Social sharing image

Replace `public/images/og-placeholder.png` with a real 1200 × 630 PNG or JPG.
Keep the same path, or update `ogImage` in `src/layouts/BaseLayout.astro`.

## 10. Domain and SEO

Set `SITE_URL` in `.env` (copy `.env.example`) only to override the production
default. The default and production URL is
`https://amethyst.anofficialamethyst.workers.dev`. This updates canonical URLs,
Open Graph URLs, `robots.txt` and `sitemap-index.xml`.

## 11. Framing and image sizes

- Site container: `1240px` max (`wrap`), `1480px` max (`wrap-wide`).
- Header height: `72px`.
- Recommended images: founder portraits ≥ 600 × 600 px; product screenshots
  ≥ 1080 px on the long edge; social image exactly 1200 × 630 px.
- Compress images before adding them. Use `loading="lazy"` and explicit
  `width`/`height` when adding new images.
