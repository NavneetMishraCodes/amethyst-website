import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectPlatform, type DetectedPlatform } from '../lib/os';
import {
  MANIFEST_PATH,
  OFFICIAL_RELEASES_URL,
  downloadButtonLabel,
  fetchUpdateManifest,
  formatPackageLabel,
  groupDownloadsByPlatform,
  packageDescription,
  type ManifestDownload,
  type PlatformId,
  type UpdateManifest,
} from '../data/releases';

type Props = {
  platforms: { id: PlatformId; label: string; short: string }[];
  channels: { label: string; status: string; note: string }[];
};

type LoadState = 'loading' | 'ready' | 'error';

const osLabel: Record<DetectedPlatform, string> = {
  android: 'Android',
  windows: 'Windows',
  linux: 'Linux',
  other: 'an unsupported or unknown system',
};

const emptyByPlatform = (): Record<PlatformId, ManifestDownload[]> => ({ android: [], windows: [], linux: [] });

function formatDate(iso: string) {
  if (!iso) return 'Not supplied';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export default function DownloadsClient({ platforms, channels }: Props) {
  const [detected, setDetected] = useState<DetectedPlatform | null>(null);
  const [selected, setSelected] = useState<PlatformId>('android');
  const [copied, setCopied] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [manifest, setManifest] = useState<UpdateManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const ua = navigator.userAgent;
    const plat = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? '';
    setDetected(detectPlatform({ userAgent: ua, platform: plat, maxTouchPoints: navigator.maxTouchPoints }));
  }, []);

  const loadManifest = useCallback(async () => {
    setLoadState('loading');
    setLoadError(null);
    try {
      const next = await fetchUpdateManifest();
      setManifest(next);
      setLoadState('ready');
    } catch (error) {
      setManifest(null);
      setLoadError(error instanceof Error ? error.message : 'The latest release information could not be loaded.');
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void loadManifest();
  }, [loadManifest]);

  const byPlatform = useMemo(
    () => (manifest ? groupDownloadsByPlatform(manifest) : emptyByPlatform()),
    [manifest],
  );

  const canRecommend = detected === 'android' || detected === 'windows' || detected === 'linux';
  const recommended = canRecommend ? (detected as PlatformId) : null;
  const recommendedLabel = platforms.find((p) => p.id === recommended)?.label;
  const selectedLabel = platforms.find((p) => p.id === selected)?.label ?? '';
  const current = byPlatform[selected];

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
    } catch {
      setCopied(null);
    }
  };

  const onTabKey = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + platforms.length) % platforms.length;
    setSelected(platforms[next].id);
    tabsRef.current[next]?.focus();
  };

  const panelStatus =
    loadState === 'loading' ? 'Checking' : loadState === 'error' ? 'Unavailable' : current.length > 0 ? 'Available' : 'Not in manifest';

  return (
    <div className="flex flex-col gap-6">
      {/* Live release status from the shared update manifest */}
      <div
        id="release-status"
        className="panel relative overflow-hidden p-5 md:p-6"
        aria-live="polite"
        data-release-state={loadState}
        data-release-version={loadState === 'ready' && manifest ? manifest.version : undefined}
      >
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,0.3),transparent_72%)]" aria-hidden="true" />
        {loadState === 'loading' && (
          <div className="relative flex items-center gap-3 text-sm text-[color:var(--fg-muted)]">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
            Loading the latest stable release…
          </div>
        )}
        {loadState === 'error' && (
          <div className="relative flex flex-col gap-3">
            <div>
              <p className="eyebrow">Latest stable release</p>
              <p className="mt-2 font-display text-xl tracking-tight">Release information could not be loaded.</p>
              <p className="mt-1 text-sm text-[color:var(--fg-muted)]">
                {loadError} No version or download is shown until the release manifest loads.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary !min-h-[40px]" onClick={() => void loadManifest()}>
                Retry
              </button>
              <a
                href={OFFICIAL_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost !min-h-[40px]"
              >
                Official GitHub Releases
              </a>
            </div>
          </div>
        )}
        {loadState === 'ready' && manifest && (
          <div className="relative flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Latest stable release</p>
              <p className="mt-2 font-display text-2xl tracking-tight md:text-3xl">
                Amethyst Ecos <span className="text-gradient">v{manifest.version}</span>
              </p>
              <p className="mt-1 text-sm text-[color:var(--fg-muted)]">
                Released {formatDate(manifest.releaseDate)}. {manifest.assets.length > 0
                  ? `${manifest.assets.length} official package${manifest.assets.length === 1 ? '' : 's'} available for download.`
                  : 'No packages are published in this manifest yet.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {manifest.mandatory && <span className="pill !border-amber/40 !text-amber">Required update</span>}
              <span className="pill !border-lavender/25">
                <span className="pill-dot" aria-hidden="true" />
                Stable channel
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        {/* Left: OS recommendation + manual selection */}
        <div className="flex flex-col gap-5">
          <div id="device-recommendation" className="panel relative overflow-hidden p-6 md:p-7" aria-live="polite">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,0.35),transparent_72%)]" aria-hidden="true" />
            <p className="eyebrow relative">Recommended for this device</p>
            {detected === null ? (
              <p className="relative mt-3 text-sm text-[color:var(--fg-muted)]">Checking your operating system…</p>
            ) : recommended ? (
              <>
                <p className="relative mt-3 font-display text-2xl tracking-tight">
                  This device looks like it runs <span className="text-gradient">{recommendedLabel}</span>.
                </p>
                <p className="relative mt-2 text-sm text-[color:var(--fg-muted)]">
                  Nothing downloads automatically. Confirm the platform, then choose a file yourself.
                </p>
                {selected !== recommended && (
                  <button type="button" className="btn btn-primary mt-5 !min-h-[42px]" onClick={() => setSelected(recommended)}>
                    Show {recommendedLabel} downloads
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="relative mt-3 font-display text-2xl tracking-tight">
                  We could not match this device to a supported platform.
                </p>
                <p className="relative mt-2 text-sm text-[color:var(--fg-muted)]">
                  {detected === 'other'
                    ? `This browser reports ${osLabel.other}. Choose Android, Windows or Linux manually below.`
                    : 'Detection is not available in this browser. Choose a platform manually below.'}
                </p>
              </>
            )}
          </div>

          <div className="panel p-5 md:p-6">
            <h3 className="font-display text-lg tracking-tight">Choose a platform manually</h3>
            <p className="mt-1 text-sm text-[color:var(--fg-muted)]">You are always in control of the platform.</p>
            <div role="tablist" aria-label="Choose your platform" className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border hairline p-1.5">
              {platforms.map((p, i) => {
                const active = selected === p.id;
                const count = byPlatform[p.id].length;
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      tabsRef.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${p.id}`}
                    aria-selected={active}
                    aria-controls={`panel-${p.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setSelected(p.id)}
                    onKeyDown={(e) => onTabKey(e, i)}
                    className={`relative flex min-h-[52px] flex-col items-center justify-center rounded-xl px-2 py-2 font-display text-sm font-medium tracking-tight transition-colors ${
                      active ? 'bg-gradient-to-br from-violet to-royal text-white shadow-lg shadow-violet/25' : 'text-[color:var(--fg-muted)] hover:bg-[color:var(--accent)]/10 hover:text-[color:var(--fg)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {p.label}
                      {recommended === p.id && (
                        <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-cyan-soft' : 'bg-cyan'}`} aria-hidden="true" />
                      )}
                    </span>
                    <span className={`mt-0.5 text-[0.65rem] font-normal uppercase tracking-wider ${active ? 'text-white/75' : 'opacity-70'}`}>
                      {loadState === 'loading'
                        ? 'Checking…'
                        : loadState === 'error'
                          ? 'Unavailable'
                          : count > 0
                            ? `${count} file${count > 1 ? 's' : ''}`
                            : 'No files yet'}
                    </span>
                  </button>
                );
              })}
            </div>

            <ul className="mt-6 space-y-3 text-sm text-[color:var(--fg-muted)]">
              <li className="flex gap-3">
                <span className="mt-0.5 text-cyan" aria-hidden="true">◆</span>
                <span>Files come from the live release manifest at <code className="font-mono text-xs">{MANIFEST_PATH}</code>.</span>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 text-cyan" aria-hidden="true">◆</span>
                <span>No automatic downloads. No fake buttons. No invented version numbers.</span>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 text-cyan" aria-hidden="true">◆</span>
                <span>
                  Need help installing? Read the <a href="/docs/installation" className="text-lavender underline underline-offset-4 hover:text-ivory">installation guide</a>.
                </span>
              </li>
            </ul>
          </div>

          <div className="panel p-5 md:p-6">
            <h3 className="font-display text-lg tracking-tight">Distribution channels</h3>
            <ul className="mt-4 divide-y divide-[color:var(--line)] text-sm">
              {channels.map((c) => (
                <li key={c.label} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <span>
                    <span className="block font-medium">{c.label}</span>
                    <span className="text-[color:var(--fg-muted)]">{c.note}</span>
                  </span>
                  <span className="pill shrink-0">
                    <span className="pill-dot" aria-hidden="true" />
                    {c.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: downloads for the selected platform */}
        <div
          role="tabpanel"
          id={`panel-${selected}`}
          aria-labelledby={`tab-${selected}`}
          className="panel relative min-h-[320px] overflow-hidden p-6 md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-2xl tracking-tight md:text-3xl">{selectedLabel} downloads</h3>
            <span className="pill">
              <span className="pill-dot" aria-hidden="true" />
              {panelStatus}
            </span>
          </div>

          {loadState === 'loading' && (
            <div className="mt-8">
              <div className="media-placeholder relative flex h-44 items-center justify-center rounded-2xl border hairline md:h-52">
                <div className="shimmer absolute inset-0 rounded-2xl opacity-60" aria-hidden="true" />
                <div className="relative flex flex-col items-center gap-3 px-6 text-center">
                  <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent text-[color:var(--accent)]" aria-hidden="true" />
                  <p className="font-display text-lg tracking-tight">Checking the latest release…</p>
                  <p className="max-w-sm text-sm text-[color:var(--fg-muted)]">
                    Reading the live release manifest for {selectedLabel} packages. Nothing downloads automatically.
                  </p>
                </div>
              </div>
            </div>
          )}

          {loadState === 'error' && (
            <div className="mt-8">
              <div className="media-placeholder relative flex h-44 items-center justify-center rounded-2xl border hairline md:h-52">
                <div className="relative flex flex-col items-center gap-3 px-6 text-center">
                  <p className="font-display text-lg tracking-tight">Downloads are unavailable right now</p>
                  <p className="max-w-sm text-sm text-[color:var(--fg-muted)]">
                    The release manifest could not be loaded, so no version or direct link is shown. Try again, or use the official GitHub Releases page as a fallback.
                  </p>
                  <div className="mt-1 flex flex-wrap justify-center gap-2">
                    <button type="button" className="btn btn-primary !min-h-[36px]" onClick={() => void loadManifest()}>
                      Retry
                    </button>
                    <a href={OFFICIAL_RELEASES_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !min-h-[36px]">
                      GitHub Releases
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {loadState === 'ready' && manifest && current.length === 0 && (
            <div className="mt-8">
              <div className="media-placeholder relative flex h-44 items-center justify-center rounded-2xl border hairline md:h-52">
                <div className="shimmer absolute inset-0 rounded-2xl opacity-60" aria-hidden="true" />
                <div className="relative flex flex-col items-center gap-3 px-6 text-center">
                  <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                    <rect x="6" y="8" width="32" height="28" rx="6" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.6" />
                    <path d="M22 15v11m0 0-4.5-4.5M22 26l4.5-4.5M14 32h16" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="font-display text-lg tracking-tight">No official {selectedLabel} package yet</p>
                  <p className="max-w-sm text-sm text-[color:var(--fg-muted)]">
                    v{manifest.version} is the latest stable release in the manifest, but it does not include an official {selectedLabel} package. When one is published, its version, date, size, SHA-256 checksum and direct link will appear here.
                  </p>
                  <a href={OFFICIAL_RELEASES_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !min-h-[36px]">
                    Official GitHub Releases
                  </a>
                </div>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div key="Version" className="rounded-xl border hairline px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">Version</p>
                  <p className="mt-1 font-display text-sm">v{manifest.version}</p>
                </div>
                <div key="Release date" className="rounded-xl border hairline px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">Release date</p>
                  <p className="mt-1 font-display text-sm">{formatDate(manifest.releaseDate)}</p>
                </div>
                <div key="File size" className="rounded-xl border hairline px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">File size</p>
                  <p className="mt-1 font-display text-sm">No file</p>
                </div>
              </div>
            </div>
          )}

          {loadState === 'ready' && manifest && current.length > 0 && (
            <ul className="mt-6 space-y-5">
              {current.map((a, i) => {
                const copyKey = `${a.version}-${a.architecture}-${a.format}-${i}`;
                return (
                  <li key={`${a.version}-${a.architecture}-${a.format}-${i}`} className="rounded-2xl border hairline p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-xl tracking-tight">
                          Version {a.version} <span className="text-[color:var(--fg-muted)]">· {formatPackageLabel(a)}</span>
                        </p>
                        <p className="mt-1 text-sm text-[color:var(--fg-muted)]">Released {formatDate(a.releaseDate)}</p>
                      </div>
                      <a href={a.url} download={a.fileName} rel="noopener" className="btn btn-primary">
                        Download {downloadButtonLabel(a)}
                      </a>
                    </div>
                    <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">File name</dt>
                        <dd className="mt-0.5 break-all">{a.fileName}</dd>
                      </div>
                      <div>
                        <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">File size</dt>
                        <dd className="mt-0.5">{a.formattedSize}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">Package</dt>
                        <dd className="mt-0.5 text-[color:var(--fg-muted)]">{packageDescription(a)}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">SHA-256 checksum</dt>
                        <dd className="mt-0.5 flex flex-wrap items-center gap-2">
                          <code className="break-all rounded-lg border hairline px-2 py-1 font-mono text-xs">{a.sha256 || 'Not supplied'}</code>
                          {a.sha256 && (
                            <button type="button" className="btn btn-ghost !min-h-[32px] !px-3 !py-1 !text-xs" onClick={() => copy(a.sha256, copyKey)}>
                              {copied === copyKey ? 'Copied' : 'Copy checksum'}
                            </button>
                          )}
                        </dd>
                      </div>
                    </dl>
                    {a.notes.length > 0 && (
                      <details className="faq mt-4 rounded-xl border hairline">
                        <summary className="flex items-center justify-between gap-3 px-4 py-3 font-display text-sm">
                          Release notes
                          <span className="faq-icon text-lg leading-none text-[color:var(--accent)]" aria-hidden="true">+</span>
                        </summary>
                        <div className="faq-body">
                          <div>
                            <ul className="list-inside list-disc space-y-1.5 px-4 pb-4 text-sm text-[color:var(--fg-muted)]">
                              {a.notes.map((n) => (
                                <li key={n}>{n}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
