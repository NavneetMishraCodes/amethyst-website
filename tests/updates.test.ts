import { describe, expect, it } from 'vitest';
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

const validateManifest = (m: Manifest) => {
  expect(m.schemaVersion).toBe(1);
  expect(m.product).toBe('amethyst-ecos');
  expect(m.channel).toBe('stable');
  expect(m.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(m.releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(typeof m.mandatory).toBe('boolean');
  expect(Array.isArray(m.notes)).toBe(true);
  expect(Array.isArray(m.assets)).toBe(true);
  for (const asset of m.assets) {
    expect(['windows', 'linux', 'android', 'macos']).toContain(asset.platform);
    expect(asset.architecture.length).toBeGreaterThan(0);
    expect(asset.format.length).toBeGreaterThan(0);
    expect(asset.url.startsWith('https://')).toBe(true);
    expect(asset.fileName).not.toMatch(/[\\/]/);
    expect(asset.sha256).toMatch(/^[a-f0-9]{64}$/i);
  }
  if (m.signature !== null) {
    expect(m.signature.algorithm).toBe('ed25519');
    expect(m.signature.value.length).toBeGreaterThan(0);
  }
};

describe('update manifest', () => {
  it('publishes the baseline 1.0.0 manifest with no fabricated assets', () => {
    const manifest = readJson('public/updates/stable.json');
    validateManifest(manifest);
    expect(manifest.version).toBe('1.0.0');
    expect(manifest.assets).toEqual([]);
    expect(manifest.signature).toBeNull();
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
