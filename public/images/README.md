# Image assets

This folder holds replaceable media. No fabricated product screenshots or stock
photos are used on the AMETHYST website.

| Path | Used on | Replace with |
| --- | --- | --- |
| `og-placeholder.png` | Social sharing image (all pages) | A real 1200 × 630 PNG/JPG. Keep the same path, or update `ogImage` in `src/layouts/BaseLayout.astro`. |
| `founders/` | Founder cards on Home and About | Real portraits. Then set `photo` in `src/data/founders.ts`, for example `/images/founders/founder-one.jpg`. |
| `ecos/` | Product screenshots on `/products/amethyst-ecos` | Real application captures. Then set `src` in `src/data/products.ts` for each screenshot entry. |

## Rules

- Use real, approved images only.
- Keep file sizes reasonable (compress images before adding them).
- Screenshot placeholders are labelled as placeholders on the page. Replace the
  entry data in `src/data/products.ts` at the same time.
