import { describe, expect, it } from 'vitest';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import {
  MANIFEST_PATH,
  OFFICIAL_RELEASES_URL,
  ManifestError,
  downloadButtonLabel,
  fetchUpdateManifest,
  formatFileSize,
  formatPackageLabel,
  groupDownloadsByPlatform,
  isDownloadable,
  isValidSha256,
  packageDescription,
  parseUpdateManifest,
  parseUpdateManifestText,
  type ManifestFetcher,
  type ReleaseAsset,
} from '../src/data/releases';

const VERSION = '1.0.1';
const RELEASE_BASE = `https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${VERSION}`;
const TEST_SIGNATURE = {
  algorithm: 'ed25519',
  keyId: 'test-key',
  value: Buffer.alloc(64, 7).toString('base64'),
};

type AssetOverrides = Partial<Omit<ReleaseAsset, 'url'>> & { url?: string; version?: string };

function asset(over: AssetOverrides = {}): Record<string, unknown> {
  const version = over.version ?? VERSION;
  const fileName = over.fileName ?? 'Amethyst-Ecos-1.0.1-amd64.deb';
  return {
    platform: over.platform ?? 'linux',
    architecture: over.architecture ?? 'x64',
    format: over.format ?? 'deb',
    fileName,
    sizeBytes: over.sizeBytes === undefined ? 1000 : over.sizeBytes,
    url:
      over.url ??
      `https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${version}/${encodeURIComponent(fileName)}`,
    sha256: over.sha256 ?? 'a'.repeat(64),
  };
}

function manifest(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    product: 'amethyst-ecos',
    productName: 'Amethyst Ecos',
    channel: 'stable',
    version: VERSION,
    releaseDate: '2027-01-15',
    mandatory: false,
    minimumSupportedVersion: '1.0.0',
    notes: ['Test note'],
    assets: [asset()],
    signature: TEST_SIGNATURE,
    ...over,
  };
}

const expectInvalid = (over: Record<string, unknown>, pattern?: RegExp) => {
  expect(() => parseUpdateManifest(manifest(over))).toThrow(ManifestError);
  if (pattern) {
    expect(() => parseUpdateManifest(manifest(over))).toThrow(pattern);
  }
};

describe('shared update manifest', () => {
  it('accepts the published signed release manifest and exposes every asset', () => {
    const text = readFileSync('public/updates/stable.json', 'utf8');
    const parsed = parseUpdateManifestText(text);
    expect(parsed.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
    expect(parsed.product).toBe('amethyst-ecos');
    expect(parsed.channel).toBe('stable');
    expect(parsed.signature?.algorithm).toBe('ed25519');
    expect(parsed.signature?.keyId.length).toBeGreaterThan(0);
    expect(parsed.assets.length).toBeGreaterThan(0);

    const releaseBase = `https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${parsed.version}`;
    for (const item of parsed.assets) {
      expect(isDownloadable(item)).toBe(true);
      expect(item.url.startsWith(`${releaseBase}/`)).toBe(true);
      expect(item.url.endsWith(`/${encodeURIComponent(item.fileName)}`)).toBe(true);
      expect(item.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(item.sizeBytes).not.toBeNull();
    }

    const grouped = groupDownloadsByPlatform(parsed);
    const total = grouped.android.length + grouped.windows.length + grouped.linux.length;
    expect(total).toBe(parsed.assets.length);
    expect(grouped.linux.map((a) => a.format)).toEqual(['rpm', 'deb']);
    expect(grouped.linux.every((a) => a.architecture === 'x64')).toBe(true);
    expect(grouped.windows.map((a) => a.format)).toEqual(['zip']);
    expect(grouped.windows[0].architecture).toBe('x64');
    expect(grouped.android.map((a) => a.format)).toEqual(['apk']);
    expect(grouped.android[0].architecture.length).toBeGreaterThan(0);
  });

  it('accepts the unsigned empty baseline fixture with no download buttons', () => {
    const text = readFileSync('tests/fixtures/updates/stable-unsigned-baseline.json', 'utf8');
    const parsed = parseUpdateManifestText(text);
    expect(parsed.version).toBe('1.0.0');
    expect(parsed.assets).toEqual([]);
    expect(parsed.signature).toBeNull();
    const grouped = groupDownloadsByPlatform(parsed);
    expect(grouped.android).toEqual([]);
    expect(grouped.windows).toEqual([]);
    expect(grouped.linux).toEqual([]);
  });

  it('accepts the signed newer test fixture and exposes every package', () => {
    const text = readFileSync('tests/fixtures/updates/stable-newer.json', 'utf8');
    const parsed = parseUpdateManifestText(text);
    expect(parsed.version).toBe(VERSION);
    expect(parsed.signature?.algorithm).toBe('ed25519');
    expect(parsed.assets).toHaveLength(4);
    const grouped = groupDownloadsByPlatform(parsed);
    expect(grouped.windows.map((a) => a.format)).toEqual(['exe']);
    expect(grouped.linux.map((a) => a.format)).toEqual(['rpm', 'deb']);
    expect(grouped.android.map((a) => a.architecture)).toEqual(['arm64']);
    for (const list of Object.values(grouped)) {
      for (const item of list) {
        expect(item.url.startsWith(`${RELEASE_BASE}/`)).toBe(true);
        expect(item.url).toBe(parsed.assets.find((a) => a.fileName === item.fileName)?.url);
      }
    }
  });

  it('keeps Linux RPM and DEB separate and only shows Android architectures that exist', () => {
    const parsed = parseUpdateManifest(
      manifest({
        version: '2.3.4',
        assets: [
          asset({ version: '2.3.4', platform: 'android', architecture: 'universal', format: 'apk', fileName: 'Amethyst-Ecos-2.3.4-android.apk' }),
          asset({ version: '2.3.4', platform: 'linux', architecture: 'x64', format: 'deb', fileName: 'Amethyst-Ecos-2.3.4-amd64.deb' }),
          asset({ version: '2.3.4', platform: 'linux', architecture: 'x64', format: 'rpm', fileName: 'Amethyst-Ecos-2.3.4-x86_64.rpm' }),
          asset({ version: '2.3.4', platform: 'windows', architecture: 'x64', format: 'zip', fileName: 'Amethyst-Ecos-2.3.4-win-x64.zip' }),
        ],
      }),
    );
    const grouped = groupDownloadsByPlatform(parsed);
    expect(grouped.linux.map((a) => [a.format, a.fileName])).toEqual([
      ['rpm', 'Amethyst-Ecos-2.3.4-x86_64.rpm'],
      ['deb', 'Amethyst-Ecos-2.3.4-amd64.deb'],
    ]);
    expect(formatPackageLabel(grouped.linux[0])).toContain('RPM');
    expect(formatPackageLabel(grouped.linux[1])).toContain('DEB');
    expect(downloadButtonLabel(grouped.linux[0])).toBe('Linux RPM (x64)');
    expect(downloadButtonLabel(grouped.linux[1])).toBe('Linux DEB (x64)');
    expect(grouped.android).toHaveLength(1);
    expect(grouped.android[0].architecture).toBe('universal');
    expect(downloadButtonLabel(grouped.android[0])).toBe('Android APK (universal)');
    expect(grouped.windows[0].format).toBe('zip');
    expect(grouped.android.some((a) => a.architecture === 'arm64')).toBe(false);
  });

  it('uses the manifest version for every card rather than a hardcoded version', () => {
    const parsed = parseUpdateManifest(
      manifest({
        version: '3.0.0',
        assets: [asset({ version: '3.0.0', fileName: 'Amethyst-Ecos-3.0.0-amd64.deb' })],
      }),
    );
    expect(parsed.version).toBe('3.0.0');
    expect(groupDownloadsByPlatform(parsed).linux[0].version).toBe('3.0.0');
  });

  it('rejects unsigned download assets, but allows the empty baseline', () => {
    expectInvalid({ signature: null }, /signed/i);
    expect(() => parseUpdateManifest(manifest({ assets: [], signature: null }))).not.toThrow();
    expectInvalid({ signature: { algorithm: 'rsa', keyId: 'x', value: TEST_SIGNATURE.value } });
    expectInvalid({ signature: { algorithm: 'ed25519', keyId: 'x', value: 'not-base64' } });
    expectInvalid({ signature: { algorithm: 'ed25519', keyId: '', value: TEST_SIGNATURE.value } });
    expectInvalid({ signature: 'signed' });
  });

  it('rejects the wrong identity, channel, schema, version or date', () => {
    expectInvalid({ product: 'other-app' }, /Amethyst Ecos/i);
    expectInvalid({ channel: 'beta' }, /stable/i);
    expectInvalid({ schemaVersion: 2 }, /schema/i);
    expectInvalid({ version: '1.0' }, /semantic version/i);
    expectInvalid({ releaseDate: '2027-02-30' }, /release date/i);
    expectInvalid({ releaseDate: '15/01/2027' }, /release date/i);
    expectInvalid({ mandatory: 'no' }, /mandatory/i);
    expectInvalid({ notes: 'notes' }, /notes/i);
    expectInvalid({ notes: [1] }, /notes/i);
    expectInvalid({ minimumSupportedVersion: '1' }, /minimumSupportedVersion/i);
  });

  it('rejects insecure URLs, non-official URLs and mismatched asset URLs', () => {
    expectInvalid({
      assets: [asset({ url: `http://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${VERSION}/Amethyst-Ecos-1.0.1-amd64.deb` })],
    }, /HTTPS/i);
    expectInvalid({
      assets: [asset({ url: `https://example.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v${VERSION}/Amethyst-Ecos-1.0.1-amd64.deb` })],
    }, /official GitHub/i);
    expectInvalid({
      assets: [asset({ url: `https://github.com/SomeoneElse/amethyst-ecos/releases/download/v${VERSION}/Amethyst-Ecos-1.0.1-amd64.deb` })],
    }, /official release asset/i);
    expectInvalid({
      assets: [asset({ url: `https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases/download/v9.9.9/Amethyst-Ecos-1.0.1-amd64.deb` })],
    }, /official release asset/i);
    expectInvalid({
      assets: [asset({ url: `${RELEASE_BASE}/DifferentName.deb` })],
    }, /file name/i);
    expectInvalid({
      assets: [asset({ url: `${RELEASE_BASE}/Amethyst-Ecos-1.0.1-amd64.deb?download=1` })],
    }, /query or fragment/i);
    expectInvalid({ assets: [asset({ url: 'not a url' })] }, /invalid download URL/i);
    expectInvalid({ assets: [asset({ fileName: '../evil.deb' })] }, /file name/i);
    expectInvalid({ assets: [asset({ fileName: 'bad\\name.deb' })] }, /file name/i);
  });

  it('rejects unsupported platforms, formats, bad checksums, bad sizes and duplicates', () => {
    expectInvalid({ assets: [asset({ platform: 'macos' as never })] }, /platform/i);
    expectInvalid({ assets: [asset({ format: 'apk' })] }, /format/i);
    expectInvalid({ assets: [asset({ platform: 'windows', format: 'rpm', fileName: 'app.rpm' })] }, /format/i);
    expectInvalid({ assets: [asset({ sha256: 'xyz' })] }, /SHA-256/i);
    expectInvalid({ assets: [asset({ sha256: 'g'.repeat(64) })] }, /SHA-256/i);
    expectInvalid({ assets: [asset({ sizeBytes: 0 })] }, /file size/i);
    expectInvalid({ assets: [asset({ sizeBytes: -5 })] }, /file size/i);
    expectInvalid({ assets: [asset({ architecture: 'x64/../../etc' })] }, /architecture/i);
    expectInvalid(
      {
        assets: [
          asset({ platform: 'linux', format: 'deb', architecture: 'x64', fileName: 'a.deb' }),
          asset({ platform: 'linux', format: 'deb', architecture: 'x64', fileName: 'b.deb' }),
        ],
      },
      /Duplicate/i,
    );
  });

  it('rejects malformed JSON and non-object roots', () => {
    expect(() => parseUpdateManifestText('{bad')).toThrow(/not valid JSON/i);
    expect(() => parseUpdateManifest([])).toThrow(/JSON object/i);
    expect(() => parseUpdateManifest(null)).toThrow(/JSON object/i);
  });
});

describe('fetchUpdateManifest', () => {
  it('requests the same-origin manifest with cache no-store', async () => {
    const fixture = readFileSync('tests/fixtures/updates/stable-newer.json', 'utf8');
    const seen: { url?: string; init?: { cache: string; headers: Record<string, string> } } = {};
    const fetcher: ManifestFetcher = async (url, init) => {
      seen.url = url;
      seen.init = init;
      return { ok: true, status: 200, json: async () => JSON.parse(fixture) };
    };
    const parsed = await fetchUpdateManifest({ fetcher });
    expect(seen.url).toBe(MANIFEST_PATH);
    expect(seen.init?.cache).toBe('no-store');
    expect(seen.init?.headers.Accept).toBe('application/json');
    expect(parsed.version).toBe(VERSION);
    expect(MANIFEST_PATH).toBe('/updates/stable.json');
    expect(OFFICIAL_RELEASES_URL).toBe('https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases');
  });

  it('shows an error on HTTP failure, network failure, bad JSON or invalid manifest', async () => {
    await expect(
      fetchUpdateManifest({ fetcher: async () => ({ ok: false, status: 503, json: async () => ({}) }) }),
    ).rejects.toThrow(/HTTP 503/);
    await expect(
      fetchUpdateManifest({
        fetcher: async () => {
          throw new Error('offline');
        },
      }),
    ).rejects.toThrow(/could not be reached/i);
    await expect(
      fetchUpdateManifest({ fetcher: async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad'); } }) }),
    ).rejects.toThrow(/not valid JSON/i);
    await expect(
      fetchUpdateManifest({ fetcher: async () => ({ ok: true, status: 200, json: async () => manifest({ product: 'other' }) }) }),
    ).rejects.toThrow(/Amethyst Ecos/i);
  });
});

describe('manifest helpers', () => {
  it('only treats assets with a valid https URL and checksum as downloadable', () => {
    const base: ReleaseAsset = {
      platform: 'linux',
      architecture: 'x64',
      format: 'deb',
      fileName: 'Amethyst-Ecos-1.0.1-amd64.deb',
      sizeBytes: 1000,
      url: `${RELEASE_BASE}/Amethyst-Ecos-1.0.1-amd64.deb`,
      sha256: 'a'.repeat(64),
    };
    expect(isDownloadable(base)).toBe(true);
    expect(isDownloadable({ ...base, url: '' })).toBe(false);
    expect(isDownloadable({ ...base, url: 'http://insecure.example/app.deb' })).toBe(false);
    expect(isDownloadable({ ...base, sha256: 'abc' })).toBe(false);
    expect(packageDescription(base)).toContain('Debian');
  });

  it('validates SHA-256 checksums and formats file sizes', () => {
    expect(isValidSha256('a'.repeat(64))).toBe(true);
    expect(isValidSha256('A1'.repeat(32))).toBe(true);
    expect(isValidSha256('abc')).toBe(false);
    expect(isValidSha256('g'.repeat(64))).toBe(false);
    expect(formatFileSize(null)).toBe('Not supplied');
    expect(formatFileSize(0)).toBe('Not supplied');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
