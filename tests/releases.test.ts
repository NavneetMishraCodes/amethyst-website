import { describe, expect, it } from 'vitest';
import {
  releases,
  formatFileSize,
  getAvailableAssets,
  isDownloadable,
  isValidSha256,
  type Release,
  type ReleaseAsset,
} from '../src/data/releases';

const asset = (over: Partial<ReleaseAsset> = {}): ReleaseAsset => ({
  platform: 'windows',
  architecture: 'x64',
  fileName: 'Amethyst.Ecos-1.0.0-windows-x64.exe',
  fileSizeBytes: 1024,
  url: 'https://github.com/example/releases/download/v1.0.0/app.exe',
  sha256: 'a'.repeat(64),
  systemRequirements: ['Windows 10 or newer'],
  ...over,
});

describe('release helpers', () => {
  it('ships no configured releases by default (nothing is invented)', () => {
    expect(releases).toEqual([]);
    expect(getAvailableAssets(releases)).toEqual([]);
  });

  it('only treats assets with an official https URL as downloadable', () => {
    expect(isDownloadable(asset())).toBe(true);
    expect(isDownloadable(asset({ url: '' }))).toBe(false);
    expect(isDownloadable(asset({ url: 'http://insecure.example/app.exe' }))).toBe(false);
    expect(isDownloadable(asset({ url: '#' }))).toBe(false);
  });

  it('returns valid assets from the newest release first', () => {
    const list: Release[] = [
      {
        version: '1.0.0',
        releaseDate: '2027-01-01',
        notes: [],
        assets: [asset({ fileName: 'old.exe' }), asset({ url: '', fileName: 'missing.exe' })],
      },
      {
        version: '1.1.0',
        releaseDate: '2027-02-01',
        notes: [],
        assets: [asset({ fileName: 'new.exe' })],
      },
    ];
    const result = getAvailableAssets(list);
    expect(result.map((r) => r.asset.fileName)).toEqual(['new.exe', 'old.exe']);
  });

  it('validates SHA-256 checksums', () => {
    expect(isValidSha256('a'.repeat(64))).toBe(true);
    expect(isValidSha256('A1'.repeat(32))).toBe(true);
    expect(isValidSha256('abc')).toBe(false);
    expect(isValidSha256('g'.repeat(64))).toBe(false);
  });

  it('formats file sizes and handles missing values', () => {
    expect(formatFileSize(null)).toBe('Not supplied');
    expect(formatFileSize(0)).toBe('Not supplied');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});
