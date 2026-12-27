/**
 * Update manifest types, validation and download selection.
 *
 * The published manifest at /updates/stable.json is the single source of truth
 * for both the website Downloads page and the Amethyst Ecos app updater.
 * Never hardcode a version or download URL here.
 */

export type PlatformId = 'android' | 'windows' | 'linux';
export type PackageFormat = 'exe' | 'msi' | 'zip' | 'rpm' | 'deb' | 'apk';

export type ReleaseAsset = {
  platform: PlatformId;
  architecture: string;
  format: PackageFormat;
  fileName: string;
  sizeBytes: number | null;
  /** Exact HTTPS GitHub Release asset URL from the manifest. */
  url: string;
  /** SHA-256 checksum, 64 hex characters. */
  sha256: string;
};

export type UpdateSignature = {
  algorithm: 'ed25519';
  keyId: string;
  value: string;
};

export type UpdateManifest = {
  schemaVersion: 1;
  product: 'amethyst-ecos';
  productName: string;
  channel: 'stable';
  version: string;
  releaseDate: string;
  mandatory: boolean;
  minimumSupportedVersion: string | null;
  notes: string[];
  assets: ReleaseAsset[];
  signature: UpdateSignature | null;
};

export type ManifestDownload = ReleaseAsset & {
  version: string;
  releaseDate: string;
  notes: string[];
  formattedSize: string;
};

export const MANIFEST_PATH = '/updates/stable.json';
export const PRODUCTION_MANIFEST_URL = 'https://amethyst.anofficialamethyst.workers.dev/updates/stable.json';
export const OFFICIAL_RELEASES_URL = 'https://github.com/AtharvSrivastavaCodes/amethyst-ecos/releases';
export const OFFICIAL_REPO_PATH = '/AtharvSrivastavaCodes/amethyst-ecos/releases/download/';

export const platforms: { id: PlatformId; label: string; short: string }[] = [
  { id: 'android', label: 'Android', short: 'Android' },
  { id: 'windows', label: 'Windows', short: 'Windows' },
  { id: 'linux', label: 'Linux', short: 'Linux' },
];

/** Distribution channels the site is ready for. Only GitHub Releases is used at launch. */
export const distributionChannels = [
  { label: 'GitHub Releases', status: 'official', note: 'Direct asset links from the live release manifest.' },
  { label: 'Google Play', status: 'future', note: 'Ready to add when available.' },
  { label: 'Microsoft Store', status: 'future', note: 'Ready to add when available.' },
  { label: 'Linux packages', status: 'manifest', note: 'RPM and DEB packages are offered when listed in the manifest.' },
] as const;

const PLATFORM_FORMATS: Record<PlatformId, readonly PackageFormat[]> = {
  windows: ['exe', 'msi', 'zip'],
  linux: ['rpm', 'deb'],
  android: ['apk'],
};

const FORMAT_ORDER: Record<PlatformId, readonly PackageFormat[]> = {
  windows: ['exe', 'msi', 'zip'],
  linux: ['rpm', 'deb'],
  android: ['apk'],
};

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHA256_RE = /^[a-f0-9]{64}$/i;
const ARCH_RE = /^[a-z0-9][a-z0-9._-]*$/;

export class ManifestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ManifestError';
  }
}

function fail(message: string): never {
  throw new ManifestError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasUnsafeFileNameChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const char = value[i];
    if (char === '/' || char === '\\' || code < 32) return true;
  }
  return false;
}

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isValidSignatureValue(value: string): boolean {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  try {
    return atob(value).length === 64;
  } catch {
    return false;
  }
}

function parseSignature(raw: unknown): UpdateSignature | null {
  if (raw === null || raw === undefined) return null;
  if (!isRecord(raw)) fail('The manifest signature must be an object or null.');
  if (raw.algorithm !== 'ed25519') fail('The manifest uses an unsupported signature algorithm.');
  if (typeof raw.keyId !== 'string' || raw.keyId.trim() === '') fail('The manifest signature keyId is missing.');
  if (typeof raw.value !== 'string' || !isValidSignatureValue(raw.value)) {
    fail('The manifest signature value is invalid.');
  }
  return { algorithm: 'ed25519', keyId: raw.keyId.trim(), value: raw.value };
}

function parseAsset(raw: unknown, version: string): ReleaseAsset {
  if (!isRecord(raw)) fail('Each manifest asset must be an object.');

  if (typeof raw.platform !== 'string') fail('An asset platform is missing.');
  const platform = raw.platform.trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(PLATFORM_FORMATS, platform)) {
    fail(`Unsupported asset platform "${platform}".`);
  }
  const supportedPlatform = platform as PlatformId;

  if (typeof raw.format !== 'string') fail('An asset format is missing.');
  const format = raw.format.trim().toLowerCase() as PackageFormat;
  if (!PLATFORM_FORMATS[supportedPlatform].includes(format)) {
    fail(`Unsupported asset format "${format}" for ${supportedPlatform}.`);
  }

  if (typeof raw.architecture !== 'string') fail('An asset architecture is missing.');
  const architecture = raw.architecture.trim().toLowerCase();
  if (!ARCH_RE.test(architecture) || architecture.length > 32) {
    fail('An asset architecture identifier is invalid.');
  }

  if (typeof raw.fileName !== 'string') fail('An asset file name is missing.');
  const fileName = raw.fileName;
  if (
    fileName.length === 0 ||
    fileName.length > 128 ||
    fileName !== fileName.trim() ||
    fileName === '.' ||
    fileName === '..' ||
    hasUnsafeFileNameChars(fileName)
  ) {
    fail('An asset file name is invalid.');
  }

  if (typeof raw.sha256 !== 'string' || !SHA256_RE.test(raw.sha256.trim())) {
    fail(`Asset "${fileName}" has an invalid SHA-256 checksum.`);
  }
  const sha256 = raw.sha256.trim().toLowerCase();

  let sizeBytes: number | null = null;
  if (raw.sizeBytes !== undefined && raw.sizeBytes !== null) {
    if (!Number.isSafeInteger(raw.sizeBytes) || (raw.sizeBytes as number) <= 0) {
      fail(`Asset "${fileName}" has an invalid file size.`);
    }
    sizeBytes = raw.sizeBytes as number;
  }

  if (typeof raw.url !== 'string') fail(`Asset "${fileName}" has no download URL.`);
  let url: URL;
  try {
    url = new URL(raw.url);
  } catch {
    fail(`Asset "${fileName}" has an invalid download URL.`);
  }
  if (url.protocol !== 'https:') fail(`Asset "${fileName}" must use an HTTPS URL.`);
  if (url.hostname !== 'github.com') fail(`Asset "${fileName}" must use the official GitHub Release host.`);
  if (url.username !== '' || url.password !== '') fail(`Asset "${fileName}" URL must not contain credentials.`);
  if (url.port !== '' && url.port !== '443') fail(`Asset "${fileName}" URL has an unexpected port.`);
  if (url.search !== '' || url.hash !== '') fail(`Asset "${fileName}" URL must not contain a query or fragment.`);

  const expectedPrefix = `${OFFICIAL_REPO_PATH}v${version}/`;
  if (!url.pathname.startsWith(expectedPrefix)) {
    fail(`Asset "${fileName}" URL is not an official release asset URL for v${version}.`);
  }
  const encodedName = url.pathname.slice(expectedPrefix.length);
  if (encodedName.length === 0 || encodedName.includes('/')) {
    fail(`Asset "${fileName}" URL does not point to a single release asset.`);
  }
  let decodedName: string;
  try {
    decodedName = decodeURIComponent(encodedName);
  } catch {
    fail(`Asset "${fileName}" URL encoding is invalid.`);
  }
  if (decodedName !== fileName) {
    fail(`Asset "${fileName}" URL does not match its file name.`);
  }

  return { platform: supportedPlatform, architecture, format, fileName, sizeBytes, url: url.href, sha256 };
}

/**
 * Strictly validates a parsed manifest object. Throws ManifestError when the
 * manifest cannot be trusted for showing download buttons.
 */
export function parseUpdateManifest(input: unknown): UpdateManifest {
  if (!isRecord(input)) fail('The update manifest must be a JSON object.');
  if (input.schemaVersion !== 1) fail('Unsupported update manifest schema version.');
  if (input.product !== 'amethyst-ecos') fail('The manifest is not for Amethyst Ecos.');
  if (typeof input.productName !== 'string' || input.productName.trim() === '') {
    fail('The manifest product name is missing.');
  }
  if (input.channel !== 'stable') fail('Only the stable release channel is supported.');

  if (typeof input.version !== 'string' || !SEMVER_RE.test(input.version)) {
    fail('The manifest version is not a valid semantic version.');
  }
  const version = input.version;

  if (typeof input.releaseDate !== 'string' || !isValidDate(input.releaseDate)) {
    fail('The manifest release date is invalid.');
  }
  if (typeof input.mandatory !== 'boolean') fail('The manifest mandatory flag must be true or false.');

  if (!Array.isArray(input.notes) || input.notes.some((note) => typeof note !== 'string')) {
    fail('The manifest release notes must be a list of strings.');
  }
  if (input.notes.length > 50 || input.notes.some((note) => (note as string).length > 1000)) {
    fail('The manifest release notes are too long.');
  }

  let minimumSupportedVersion: string | null = null;
  if (input.minimumSupportedVersion !== undefined && input.minimumSupportedVersion !== null) {
    if (typeof input.minimumSupportedVersion !== 'string' || !SEMVER_RE.test(input.minimumSupportedVersion)) {
      fail('The manifest minimumSupportedVersion is invalid.');
    }
    minimumSupportedVersion = input.minimumSupportedVersion;
  }

  const signature = parseSignature(input.signature);
  if (!Array.isArray(input.assets)) fail('The manifest assets must be a list.');
  if (input.assets.length > 64) fail('The manifest lists too many assets.');

  const assets: ReleaseAsset[] = [];
  const seen = new Set<string>();
  for (const rawAsset of input.assets) {
    const asset = parseAsset(rawAsset, version);
    const identifier = `${asset.platform}:${asset.architecture}:${asset.format}`;
    if (seen.has(identifier)) fail(`Duplicate manifest asset "${identifier}".`);
    seen.add(identifier);
    assets.push(asset);
  }

  // Download buttons are shown only for signed metadata. The current v1.0.0
  // baseline may have zero assets with a null signature, but real assets must
  // never be offered without a signature block.
  if (assets.length > 0 && signature === null) {
    fail('The manifest must be signed before download assets can be offered.');
  }

  return {
    schemaVersion: 1,
    product: 'amethyst-ecos',
    productName: input.productName.trim(),
    channel: 'stable',
    version,
    releaseDate: input.releaseDate,
    mandatory: input.mandatory,
    minimumSupportedVersion,
    notes: input.notes as string[],
    assets,
    signature,
  };
}

export function parseUpdateManifestText(text: string): UpdateManifest {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    fail('The update manifest is not valid JSON.');
  }
  return parseUpdateManifest(data);
}

export type ManifestFetchResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

export type ManifestFetcher = (
  url: string,
  init: { cache: 'no-store'; headers: Record<string, string> },
) => Promise<ManifestFetchResponse>;

/**
 * Fetches and validates the live manifest from the same origin. Uses no-store
 * so a new release manifest is visible without a stale browser cache.
 */
export async function fetchUpdateManifest(options?: {
  url?: string;
  fetcher?: ManifestFetcher;
}): Promise<UpdateManifest> {
  const url = options?.url ?? MANIFEST_PATH;
  const fetcher: ManifestFetcher = options?.fetcher ?? ((input, init) => fetch(input, init));
  let response: ManifestFetchResponse;
  try {
    response = await fetcher(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('The latest release information could not be reached. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`The latest release information could not be loaded (HTTP ${response.status}).`);
  }
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error('The latest release information is not valid JSON.');
  }
  return parseUpdateManifest(data);
}

export function isValidSha256(value: string): boolean {
  return SHA256_RE.test(value.trim());
}

export function hasValidUrl(value: string): boolean {
  return /^https:\/\/\S+$/.test(value.trim());
}

/** An asset is downloadable only when it has a valid https URL and checksum. */
export function isDownloadable(asset: ReleaseAsset): boolean {
  return hasValidUrl(asset.url) && isValidSha256(asset.sha256);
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

export function formatPackageLabel(asset: Pick<ReleaseAsset, 'platform' | 'format' | 'architecture'>): string {
  const arch = asset.architecture === 'universal' ? '' : ` (${asset.architecture})`;
  switch (asset.format) {
    case 'exe':
      return `Windows installer${arch}`;
    case 'msi':
      return `Windows installer (MSI)${arch}`;
    case 'zip':
      return `Windows ZIP bundle${arch}`;
    case 'rpm':
      return `RPM package${arch}`;
    case 'deb':
      return `DEB package${arch}`;
    case 'apk':
      return asset.architecture === 'universal' ? 'Android APK (universal)' : `Android APK (${asset.architecture})`;
  }
}

export function packageDescription(asset: Pick<ReleaseAsset, 'platform' | 'format'>): string {
  switch (asset.format) {
    case 'exe':
      return 'Run the installer to update or install Amethyst Ecos on 64-bit Windows.';
    case 'msi':
      return 'Windows Installer package for 64-bit Windows.';
    case 'zip':
      return 'Extract the ZIP and run the app. In-app updates replace these files safely.';
    case 'rpm':
      return 'For Fedora, RHEL and compatible RPM-based distributions.';
    case 'deb':
      return 'For Debian, Ubuntu and compatible DEB-based distributions.';
    case 'apk':
      return 'Android opens its package installer after the download. Confirm the installation to approve it.';
  }
}

export function downloadButtonLabel(asset: Pick<ReleaseAsset, 'platform' | 'format' | 'architecture'>): string {
  switch (asset.format) {
    case 'exe':
      return 'Windows (EXE)';
    case 'msi':
      return 'Windows (MSI)';
    case 'zip':
      return 'Windows (ZIP)';
    case 'rpm':
      return `Linux RPM${asset.architecture === 'universal' ? '' : ` (${asset.architecture})`}`;
    case 'deb':
      return `Linux DEB${asset.architecture === 'universal' ? '' : ` (${asset.architecture})`}`;
    case 'apk':
      return asset.architecture === 'universal' ? 'Android APK (universal)' : `Android APK (${asset.architecture})`;
  }
}

/** Groups validated assets by platform, keeping RPM and DEB as separate entries. */
export function groupDownloadsByPlatform(manifest: UpdateManifest): Record<PlatformId, ManifestDownload[]> {
  const grouped: Record<PlatformId, ManifestDownload[]> = { android: [], windows: [], linux: [] };
  for (const asset of manifest.assets) {
    if (!isDownloadable(asset)) continue;
    grouped[asset.platform].push({
      ...asset,
      version: manifest.version,
      releaseDate: manifest.releaseDate,
      notes: manifest.notes,
      formattedSize: formatFileSize(asset.sizeBytes),
    });
  }
  for (const platform of Object.keys(grouped) as PlatformId[]) {
    const order = FORMAT_ORDER[platform];
    grouped[platform].sort((a, b) => {
      const byFormat = order.indexOf(a.format) - order.indexOf(b.format);
      return byFormat !== 0 ? byFormat : a.architecture.localeCompare(b.architecture);
    });
  }
  return grouped;
}
