import { useEffect, useMemo, useRef, useState } from 'react';
import { detectPlatform, type DetectedPlatform } from '../lib/os';
import type { PlatformId } from '../data/releases';

export type DownloadAsset = {
  version: string;
  releaseDate: string;
  notes: string[];
  platform: PlatformId;
  architecture: string;
  fileName: string;
  fileSize: string;
  url: string;
  sha256: string;
  systemRequirements: string[];
};

type Props = {
  assets: DownloadAsset[];
  platforms: { id: PlatformId; label: string; short: string }[];
  channels: { label: string; status: string; note: string }[];
};

const osLabel: Record<DetectedPlatform, string> = {
  android: 'Android',
  windows: 'Windows',
  linux: 'Linux',
  other: 'an unsupported or unknown system',
};

function formatDate(iso: string) {
  if (!iso) return 'Not supplied';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function DownloadsClient({ assets, platforms, channels }: Props) {
  const [detected, setDetected] = useState<DetectedPlatform | null>(null);
  const [selected, setSelected] = useState<PlatformId>('android');
  const [copied, setCopied] = useState<string | null>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const ua = navigator.userAgent;
    const plat = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? '';
    setDetected(detectPlatform({ userAgent: ua, platform: plat, maxTouchPoints: navigator.maxTouchPoints }));
  }, []);

  const byPlatform = useMemo(() => {
    const map: Record<PlatformId, DownloadAsset[]> = { android: [], windows: [], linux: [] };
    for (const a of assets) map[a.platform].push(a);
    return map;
  }, [assets]);

  const canRecommend = detected === 'android' || detected === 'windows' || detected === 'linux';
  const recommended = canRecommend ? (detected as PlatformId) : null;
  const recommendedLabel = platforms.find((p) => p.id === recommended)?.label;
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

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
      {/* Left: OS recommendation + manual selection */}
      <div className="flex flex-col gap-5">
        <div className="panel relative overflow-hidden p-6 md:p-7" aria-live="polite">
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
                    {count > 0 ? `${count} file${count > 1 ? 's' : ''}` : 'No files yet'}
                  </span>
                </button>
              );
            })}
          </div>

          <ul className="mt-6 space-y-3 text-sm text-[color:var(--fg-muted)]">
            <li className="flex gap-3">
              <span className="mt-0.5 text-cyan" aria-hidden="true">◆</span>
              <span>Files only appear when official release metadata is supplied.</span>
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
          <h3 className="font-display text-2xl tracking-tight md:text-3xl">{platforms.find((p) => p.id === selected)?.label} downloads</h3>
          <span className="pill">
            <span className="pill-dot" aria-hidden="true" />
            {current.length > 0 ? 'Available' : 'Upcoming'}
          </span>
        </div>

        {current.length === 0 ? (
          <div className="mt-8">
            <div className="media-placeholder relative flex h-44 items-center justify-center rounded-2xl border hairline md:h-52">
              <div className="shimmer absolute inset-0 rounded-2xl opacity-60" aria-hidden="true" />
              <div className="relative flex flex-col items-center gap-3 px-6 text-center">
                <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                  <rect x="6" y="8" width="32" height="28" rx="6" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.6" />
                  <path d="M22 15v11m0 0-4.5-4.5M22 26l4.5-4.5M14 32h16" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="font-display text-lg tracking-tight">Release files are coming soon</p>
                <p className="max-w-sm text-sm text-[color:var(--fg-muted)]">
                  No official {platforms.find((p) => p.id === selected)?.label} package is published yet. When a release is ready, the version, date, size, SHA-256 checksum and official link will appear here.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {['Version', 'Release date', 'File size'].map((label) => (
                <div key={label} className="rounded-xl border hairline px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">{label}</p>
                  <p className="mt-1 font-display text-sm">Awaiting release</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-[color:var(--fg-muted)]">
              In the meantime, you can read the <a href="/products/amethyst-ecos" className="text-lavender underline underline-offset-4 hover:text-ivory">product overview</a> or the <a href="/docs/faqs" className="text-lavender underline underline-offset-4 hover:text-ivory">FAQs</a>.
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-5">
            {current.map((a, i) => (
              <li key={`${a.version}-${a.architecture}-${i}`} className="rounded-2xl border hairline p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xl tracking-tight">
                      Version {a.version} <span className="text-[color:var(--fg-muted)]">· {a.architecture}</span>
                    </p>
                    <p className="mt-1 text-sm text-[color:var(--fg-muted)]">Released {formatDate(a.releaseDate)}</p>
                  </div>
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary" download>
                    Download {a.fileName}
                  </a>
                </div>
                <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">File name</dt>
                    <dd className="mt-0.5 break-all">{a.fileName}</dd>
                  </div>
                  <div>
                    <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">File size</dt>
                    <dd className="mt-0.5">{a.fileSize}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">SHA-256 checksum</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-2">
                      <code className="break-all rounded-lg border hairline px-2 py-1 font-mono text-xs">{a.sha256 || 'Not supplied'}</code>
                      {a.sha256 && (
                        <button type="button" className="btn btn-ghost !min-h-[32px] !px-3 !py-1 !text-xs" onClick={() => copy(a.sha256, `${a.version}-${i}`)}>
                          {copied === `${a.version}-${i}` ? 'Copied' : 'Copy checksum'}
                        </button>
                      )}
                    </dd>
                  </div>
                  {a.systemRequirements.length > 0 && (
                    <div className="sm:col-span-2">
                      <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--fg-muted)]">System requirements</dt>
                      <dd className="mt-1">
                        <ul className="list-inside list-disc space-y-1">
                          {a.systemRequirements.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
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
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
