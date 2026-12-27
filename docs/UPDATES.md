# Amethyst Ecos update manifest

The website hosts update metadata at:

`https://amethyst.anofficialamethyst.workers.dev/updates/stable.json`

Installation packages are hosted on GitHub Releases:
`https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases`.

The website does not host the packages. Cloudflare Workers Static Assets serves
the built `dist/` folder; see `docs/CLOUDFLARE-DEPLOYMENT.md` for deployment.

## Files

- `public/updates/stable.json` — the published stable manifest. It currently
  describes the v1.0.0 baseline with no assets and `signature: null`, because
  no GitHub Release with real packages has been published yet.
- `public/_headers` — Cloudflare headers. `/updates/*.json` is served with
  `Cache-Control: no-store, max-age=0, must-revalidate`. It is copied to
  `dist/_headers` and read by Workers Static Assets.
- `tests/fixtures/updates/stable-newer.json` — a test-only fixture with a
  simulated v1.0.1 release. It is not copied to the production output.
- `scripts/sign-update-manifest.mjs` — Ed25519 key generation, signing and
  verification helper.
- `wrangler.jsonc` — Worker `amethyst` static-assets configuration.
- `docs/CLOUDFLARE-DEPLOYMENT.md` — Cloudflare Worker build, deploy and
  verification guide.

## Manifest schema

| Field | Meaning |
| --- | --- |
| `schemaVersion` | Schema version. Currently `1`. |
| `product` | Product identifier. `amethyst-ecos`. |
| `productName` | Display name. |
| `channel` | Release channel. `stable`. |
| `version` | Latest semantic version. |
| `releaseDate` | ISO publication date (`YYYY-MM-DD`). |
| `mandatory` | Whether the update is required. Keep `false` unless there is a genuine compatibility or security need. |
| `minimumSupportedVersion` | Optional minimum version that can update in place. |
| `notes` | Release notes shown in the app. |
| `assets` | Platform-specific packages. Each asset has `platform`, `architecture`, `format`, `fileName`, `sizeBytes`, `url` (HTTPS only) and `sha256` (64 hex characters). |
| `signature` | `{ algorithm: "ed25519", keyId, value }` or `null`. The signature covers the canonical JSON of the manifest with `signature` removed. |

Supported targets discovered from the existing packaging scripts:

- Windows x64 (`windows` / `x64` / `zip`, or `exe`/`msi` when a real installer exists)
- Linux RPM x64 (`linux` / `x64` / `rpm`)
- Linux DEB x64 (`linux` / `x64` / `deb`)
- Android (`android` / architecture or `universal` / `apk`)

The schema accepts additional platform and architecture values in the future.

## Signing

The private key must stay outside both repositories. The recommended location
on the developer machine is:

`$HOME/.config/amethyst-update-keys/private.pem`

Generate a key pair once (creates the folder with restricted permissions and
the file as mode `0600`):

```bash
mkdir -p "$HOME/.config/amethyst-update-keys" && chmod 700 "$HOME/.config/amethyst-update-keys"
node scripts/sign-update-manifest.mjs --generate "$HOME/.config/amethyst-update-keys/private.pem"
```

Keep the private key secret and backed up. The command prints the base64 raw
public key (32 bytes) for the app build:

```bash
--dart-define=AMETHYST_UPDATE_PUBLIC_KEY=<base64 raw 32-byte public key>
```

After editing `public/updates/stable.json` for a release, sign it:

```bash
node scripts/sign-update-manifest.mjs public/updates/stable.json \
  --key "$HOME/.config/amethyst-update-keys/private.pem" \
  --key-id amethyst-ecos-stable-1
```

Verify a signed manifest:

```bash
node scripts/sign-update-manifest.mjs --verify public/updates/stable.json \
  --public-key <base64 raw 32-byte public key>
```

Or verify with the private key:

```bash
node scripts/sign-update-manifest.mjs --verify public/updates/stable.json \
  --key "$HOME/.config/amethyst-update-keys/private.pem"
```

If the public key is not configured in the app, the app refuses to download or
install updates. SHA-256 alone detects corruption; it is not a signature.
Never publish a release manifest with `signature: null` for a newer version.

## Cloudflare Workers

- Build command: `npm run build`
- Output directory: `dist`
- Deploy command: `npx wrangler deploy` (existing GitHub Workers Builds runs
  these automatically on a push to `main`)
- Worker name: `amethyst`
- Production URL: `https://amethyst.anofficialamethyst.workers.dev`
- `SITE_URL` defaults to the production URL; set it only to override.
- After deployment, test `https://amethyst.anofficialamethyst.workers.dev/updates/stable.json`
  and confirm the response has `cache-control: no-store, max-age=0, must-revalidate`.

## Downloads page and future releases

The Downloads page (`src/pages/downloads.astro` + `src/components/DownloadsClient.tsx`)
fetches `/updates/stable.json` with `cache: 'no-store'` and validates it in the
browser before showing any button. The version and download links come from
the manifest; Linux RPM and DEB are listed separately, Android only shows
published architectures, and missing packages show an unavailable state with a
fallback to the official GitHub Releases page. No separate release data or
hardcoded version exists in the website code.

Full steps live in `Amethyst-Ecos/docs/RELEASING.md`. For a release (v1.0.0 is
the first official updater-enabled release; v1.0.1 is the first future
update):

1. Bump `pubspec.yaml` when needed, build the Linux RPM/DEB, Android APK and
   Windows ZIP with `AMETHYST_UPDATE_MANIFEST_URL` and `AMETHYST_UPDATE_PUBLIC_KEY`.
2. Create the GitHub Release for the version tag in
   `AtharvSrivastavaCodes/amethyst-ecos` and upload the real packages.
3. In `Amethyst-Ecos`, run `tool/prepare_release.mjs --version <version> --date <date> --key "$HOME/.config/amethyst-update-keys/private.pem"`.
   It validates the packages, calculates checksums, builds official asset URLs,
   signs and verifies the manifest, and only then atomically updates
   `public/updates/stable.json`. Use `--dry-run` to test without changing files.
4. Verify the signed manifest, run `npm run test && npm run check && npm run build`,
   then commit and push. Cloudflare deploys the manifest on push to `main`.
5. Confirm the deployed manifest and `/downloads` page show the new version and
   packages. No Downloads page code change is needed for a new release.
6. Test the update in an installed updater-enabled app on each platform.

Never publish an unsigned manifest with assets: the website parser requires a
signature block whenever assets exist, and the app verifies Ed25519 before
trusting asset URLs. The scripts never push, publish, create releases, or hold
signing secrets. The test fixture under `tests/fixtures/updates/` is never
published and its signature is a structural test placeholder only.
