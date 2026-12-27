# Amethyst Website — Cloudflare Workers deployment guide

This document describes the existing Cloudflare Workers deployment for the
Astro static website. It does not change the Cloudflare dashboard settings.

## Existing production setup

| Item | Value |
| --- | --- |
| Repository | `https://github.com/NavneetMishraCodes/amethyst-website` |
| Branch | `main` |
| Worker name | `amethyst` |
| Production URL | `https://amethyst.anofficialamethyst.workers.dev` |
| Production manifest URL | `https://amethyst.anofficialamethyst.workers.dev/updates/stable.json` |
| Platform | Cloudflare Workers Static Assets |
| Framework | Astro 5, `output: 'static'` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Deploy command | `npx wrangler deploy` |
| GitHub integration | Existing GitHub-connected Workers Builds is enabled |
| Build cache | Enabled (existing setting) |
| Include/exclude paths | Existing settings are preserved |
| Custom domain/route | None. The `workers.dev` address stays the production address. |

The GitHub Actions workflow `.github/workflows/ci.yml` is only CI (check,
lint, test, build). It is not a second deployment pipeline.

## Wrangler configuration

`wrangler.jsonc` in the repository root configures the existing Worker for
static assets:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "amethyst",
  "compatibility_date": "2026-12-27",
  "workers_dev": true,
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page"
  },
  "observability": {
    "enabled": true
  }
}
```

Why this configuration:

- `name: "amethyst"` updates the existing Worker; it does not create a second
  Worker.
- `workers_dev: true` keeps the production `workers.dev` address working.
- `assets.directory: "./dist"` uploads the Astro build output as static assets.
- `assets.not_found_handling: "404-page"` serves the custom Astro 404 page
  (`src/pages/404.astro` builds to `dist/404.html`) for missing paths.
- There is no `main` Worker entry point and no Astro Cloudflare SSR adapter,
  because the site is fully static.
- `observability.enabled: true` keeps Worker logs available.

Wrangler is pinned as a project dev dependency in `package.json`
(`"wrangler": "4.177.0"`) and `package-lock.json`, so
`npx wrangler deploy` uses the tested project version instead of a global CLI.

## Site URL configuration

`astro.config.mjs` chooses `site` in this priority order:

1. `process.env.SITE_URL`
2. `SITE_URL` from an environment file (loaded by Vite `loadEnv`)
3. `https://amethyst.anofficialamethyst.workers.dev`

`.env.example` contains the production URL. The CI workflow uses the same
production URL as its fallback and never contains secrets.

This value controls canonical links, Open Graph URLs, `sitemap-index.xml` and
`robots.txt`.

### Cloudflare Workers Builds variable

In the Cloudflare dashboard, open Worker `amethyst` → Settings → Build →
**Build variables and secrets**, then add a plain build variable:

- Name: `SITE_URL`
- Value: `https://amethyst.anofficialamethyst.workers.dev`

It is optional because the code defaults to the production URL, but setting it
makes the canonical URL explicit in Cloudflare builds. Never put the Ed25519
private signing key or API tokens in the repository or CI workflow; signing
happens locally. Do not change the existing build command (`npm run build`),
deploy command (`npx wrangler deploy`), branch (`main`), cache, include/exclude
paths or Worker name.

## Dynamic Downloads page

`/downloads` is still a static Astro page, but its download hub fetches the
same-origin manifest at `/updates/stable.json` on every visit with
`cache: 'no-store'`:

- The page validates the manifest structure and asset metadata in the browser
  before showing buttons (product identity, stable channel, semantic version,
  supported platforms/formats, HTTPS official GitHub Release asset URLs,
  SHA-256 checksums, signature block required whenever assets exist).
- The version shown on the page comes from the manifest, never from a
  hardcoded value. Updating only `public/updates/stable.json` and deploying the
  site is enough to change the displayed version and download buttons; no
  Downloads page code edit is required.
- Linux RPM and DEB are shown as separate packages; Android shows only the
  architectures present in the manifest; missing platforms show a clear
  unavailable state; manifest errors show a retry action and a fallback link to
  the official GitHub Releases page.
- Download buttons use the exact manifest asset URLs directly (`download`
  attribute, no GitHub Releases page, no new tab).

## Automatic deployment after a push to main

The existing Workers Builds GitHub connection deploys automatically when
changes are pushed to `main`:

1. Checkout `main` in the Cloudflare build environment.
2. Run `npm run build` using the repository's npm lockfile.
3. Run `npx wrangler deploy` with `wrangler.jsonc` in the repository root.
4. Cloudflare uploads `dist/` as static assets to the `amethyst` Worker and
   serves it at `https://amethyst.anofficialamethyst.workers.dev`.

No change to the Cloudflare build/deploy commands is needed for the updater.
The build cache and include/exclude path settings stay as configured in the
dashboard. This repository does not run or change those dashboard settings.

## Update manifest and headers

- Source manifest: `public/updates/stable.json`
- Source headers: `public/_headers`
- Build output: `dist/updates/stable.json` and `dist/_headers`

Astro copies both files from `public/` into `dist/`. Cloudflare Workers Static
Assets reads `_headers` from the asset directory, so the generated
`dist/_headers` applies these rules:

```
/updates/*.json
  Cache-Control: no-store, max-age=0, must-revalidate
```

All other site assets keep the default Cloudflare caching behaviour. The
current baseline manifest for v1.0.0 has `assets: []` and `signature: null`
because no signed release assets exist yet.

## Verify the deployed manifest and headers

After deployment, run:

```bash
curl -sS -D - https://amethyst.anofficialamethyst.workers.dev/updates/stable.json
```

Check that:

- HTTP status is `200`.
- `content-type` is JSON (`application/json` or `application/json; charset=utf-8`).
- `cache-control` is `no-store, max-age=0, must-revalidate`.
- The body is valid JSON with `product: "amethyst-ecos"`, `channel: "stable"`
  and `version: "1.0.0"` (until a newer signed release is published).

Validate the JSON locally:

```bash
npm run build
node -e "JSON.parse(require('node:fs').readFileSync('dist/updates/stable.json','utf8')); console.log('manifest JSON is valid')"
test -f dist/_headers && test -f dist/404.html && test -f dist/updates/stable.json
```

Check the custom 404 page:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://amethyst.anofficialamethyst.workers.dev/does-not-exist
```

It should return `404` and serve the Astro 404 page.

Check the dynamic Downloads page:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://amethyst.anofficialamethyst.workers.dev/downloads
```

Open it in a browser and confirm the release status shows the manifest version
and the download buttons match the signed manifest assets. A manifest change
only requires the new `stable.json` to be deployed; no Downloads page code
change is needed.

## Local checks without deploying

```bash
npm ci
npm run check
npm run lint
npm run test
npm run build
npx wrangler deploy --dry-run
npx wrangler dev --port 8787
```

In another terminal:

```bash
curl -i http://127.0.0.1:8787/updates/stable.json
```

`--dry-run` validates the build and Wrangler config without uploading. Do not
run a real deployment from a development machine unless that is intended; the
normal path is a push to `main` reviewed by the developer.

## Dashboard changes still required

None for the updater or the Worker URL. The Worker already exists with the
Worker name `amethyst`, the GitHub connection, build command, deploy command,
cache and path settings are already enabled. The only optional item is setting
`SITE_URL` in the Cloudflare build environment to the same production URL;
the code already defaults to it.
