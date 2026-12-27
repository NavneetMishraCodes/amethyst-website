import { describe, expect, it } from 'vitest';
import { Buffer } from 'node:buffer';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

type ManifestAsset = {
  platform: string;
  architecture: string;
  format: string;
  fileName: string;
  sizeBytes: number | null;
  url: string;
  sha256: string;
};

type Manifest = {
  schemaVersion: number;
  product: string;
  productName: string;
  channel: string;
  version: string;
  releaseDate: string;
  mandatory: boolean;
  minimumSupportedVersion?: string;
  notes: string[];
  assets: ManifestAsset[];
  signature: { algorithm: string; keyId: string; value: string } | null;
};

const readJson = (path: string): Manifest =>
  JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as Manifest;

const FORMATS_BY_PLATFORM: Record<string, readonly string[]> = {
  windows: ['exe', 'msi', 'zip'],
  linux: ['rpm', 'deb'],
  android: ['apk'],
  macos: [],
};

const validateManifest = (m: Manifest) => {
  expect(m.schemaVersion).toBe(1);
  expect(m.product).toBe('amethyst-ecos');
  expect(m.channel).toBe('stable');
  expect(m.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/);
  expect(m.releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(typeof m.mandatory).toBe('boolean');
  expect(Array.isArray(m.notes)).toBe(true);
  expect(Array.isArray(m.assets)).toBe(true);
  for (const asset of m.assets) {
    expect(Object.keys(FORMATS_BY_PLATFORM)).toContain(asset.platform);
    expect(FORMATS_BY_PLATFORM[asset.platform]).toContain(asset.format);
    expect(asset.architecture).toMatch(/^[a-z0-9][a-z0-9._-]*$/);
    expect(asset.format.length).toBeGreaterThan(0);
    expect(asset.url.startsWith('https://')).toBe(true);
    expect(asset.fileName).not.toMatch(/[\\/]/);
    expect(asset.sha256).toMatch(/^[a-f0-9]{64}$/i);
    expect(asset.sizeBytes === null || (Number.isSafeInteger(asset.sizeBytes) && asset.sizeBytes > 0)).toBe(true);
  }
  if (m.signature !== null) {
    expect(m.signature.algorithm).toBe('ed25519');
    expect(m.signature.keyId.length).toBeGreaterThan(0);
    expect(m.signature.value.length).toBeGreaterThan(0);
    expect(m.signature.value).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
    expect(Buffer.from(m.signature.value, 'base64').length).toBe(64);
  }
};

describe('update manifest', () => {
  it('publishes a signed release with real, verified assets', () => {
    const manifest = readJson('public/updates/stable.json');
    validateManifest(manifest);
    expect(manifest.assets.length).toBeGreaterThan(0);
    expect(manifest.signature).not.toBeNull();

    const releasePrefix = `https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${manifest.version}/`;
    const seen = new Set<string>();
    for (const asset of manifest.assets) {
      expect(asset.url).toBe(`${releasePrefix}${asset.fileName}`);
      expect(asset.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(asset.fileName.toLowerCase()).toContain(asset.format);
      if (asset.platform === 'linux') expect(asset.architecture).toBe('x64');
      const identifier = `${asset.platform}:${asset.architecture}:${asset.format}`;
      expect(seen.has(identifier)).toBe(false);
      seen.add(identifier);
    }

    const platforms = new Set(manifest.assets.map((a) => `${a.platform}:${a.format}`));
    expect(platforms.has('linux:rpm')).toBe(true);
    expect(platforms.has('linux:deb')).toBe(true);
    expect(platforms.has('android:apk')).toBe(true);
    expect(platforms.has('windows:zip')).toBe(true);
  });

  it('preserves the unsigned empty baseline fixture', () => {
    const baseline = readJson('tests/fixtures/updates/stable-unsigned-baseline.json');
    validateManifest(baseline);
    expect(baseline.version).toBe('1.0.0');
    expect(baseline.assets).toEqual([]);
    expect(baseline.signature).toBeNull();
  });

  it('has a valid newer-version test fixture outside public/', () => {
    const fixture = readJson('tests/fixtures/updates/stable-newer.json');
    validateManifest(fixture);
    expect(fixture.version).toBe('1.0.1');
    expect(fixture.assets.length).toBeGreaterThan(0);
    expect(fixture.signature).not.toBeNull();
    for (const asset of fixture.assets) {
      expect(asset.url).toMatch(
        /^https:\/\/github\.com\/AtharvSrivastavaCodes\/amethyst-ecos\/releases\/download\/v1\.0\.1\//,
      );
    }
  });

  it('keeps update manifests out of caches with Cloudflare headers', () => {
    const headersPath = resolve(process.cwd(), 'public/_headers');
    expect(existsSync(headersPath)).toBe(true);
    const headers = readFileSync(headersPath, 'utf8');
    expect(headers).toContain('/updates/*.json');
    expect(headers).toContain('Cache-Control: no-store, max-age=0, must-revalidate');
  });
});
