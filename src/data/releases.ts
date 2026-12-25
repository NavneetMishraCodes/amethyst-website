/**
 * Release metadata for downloads.
 *
 * IMPORTANT: no release is configured yet. The downloads page will show an
 * honest "upcoming release" state until real metadata is added below.
 * Do not invent version numbers, dates, file sizes, checksums or URLs.
 *
 * When a real release exists, add an entry like this:
 *
 * {
 *   version: '1.0.0',
 *   releaseDate: '2027-01-15',
 *   notes: ['First public release.'],
 *   assets: [
 *     {
 *       platform: 'windows',
 *       architecture: 'x64',
 *       fileName: 'Amethyst.Ecos-1.0.0-windows-x64.exe',
 *       fileSizeBytes: 48234496,
 *       url: 'https://github.com/<org>/<repo>/releases/download/v1.0.0/...',
 *       sha256: '<64 hex characters>',
 *       systemRequirements: ['Windows 10 or newer', 'Same local network as your other devices'],
 *     },
 *   ],
 * }
 */

export type PlatformId = 'android' | 'windows' | 'linux';

export type ReleaseAsset = {
  platform: PlatformId;
  /** CPU architecture, for example 'x64' or 'arm64'. */
  architecture: string;
  fileName: string;
  fileSizeBytes: number | null;
  /** Official release URL. An asset without a URL is never shown as downloadable. */
  url: string;
  /** SHA-256 checksum, 64 hex characters. Empty until supplied. */
  sha256: string;
  systemRequirements: string[];
};

export type Release = {
  version: string;
  /** ISO date, for example '2027-01-15'. */
  releaseDate: string;
  notes: string[];
  assets: ReleaseAsset[];
};

export const releases: Release[] = [];

export const platforms: { id: PlatformId; label: string; short: string }[] = [
  { id: 'android', label: 'Android', short: 'Android' },
  { id: 'windows', label: 'Windows', short: 'Windows' },
  { id: 'linux', label: 'Linux', short: 'Linux' },
];

/** Distribution channels the site is ready for. Only GitHub Releases is used at launch. */
export const distributionChannels = [
  { label: 'GitHub Releases', status: 'planned', note: 'Official release host at launch.' },
  { label: 'Google Play', status: 'future', note: 'Ready to add when available.' },
  { label: 'Microsoft Store', status: 'future', note: 'Ready to add when available.' },
  { label: 'Linux packages', status: 'future', note: 'Ready to add when available.' },
] as const;

const SHA256_RE = /^[a-f0-9]{64}$/i;

export function isValidSha256(value: string): boolean {
  return SHA256_RE.test(value.trim());
}

export function hasValidUrl(value: string): boolean {
  return /^https:\/\/\S+$/.test(value.trim());
}

/** An asset is downloadable only when it has an official https URL. */
export function isDownloadable(asset: ReleaseAsset): boolean {
  return hasValidUrl(asset.url);
}

/** Returns the downloads a visitor can actually use: latest release first, valid assets only. */
export function getAvailableAssets(list: Release[]): { release: Release; asset: ReleaseAsset }[] {
  const sorted = [...list].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  const out: { release: Release; asset: ReleaseAsset }[] = [];
  for (const release of sorted) {
    for (const asset of release.assets) {
      if (isDownloadable(asset)) out.push({ release, asset });
    }
  }
  return out;
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return 'Not supplied';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
