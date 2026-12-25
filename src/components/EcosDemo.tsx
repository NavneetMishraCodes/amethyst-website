import { useEffect, useRef, useState } from 'react';

/**
 * Interactive concept preview for Amethyst Ecos.
 * Everything here happens inside the browser. No network is used and no data
 * leaves the page. It is clearly labelled as a simulation, not an app capture.
 */

type DeviceId = 'phone' | 'laptop';
type Mode = 'messages' | 'files';
type Message = { id: number; from: DeviceId; text: string };
type SharedFile = { id: number; name: string; size: string; from: DeviceId; progress: number };

const SAMPLE_FILES = [
  { name: 'studio-notes.pdf', size: '1.2 MB' },
  { name: 'concept-frame.png', size: '3.8 MB' },
  { name: 'project-archive.zip', size: '12.4 MB' },
];

const DEVICE_LABEL: Record<DeviceId, string> = { phone: 'Phone (Android)', laptop: 'Laptop (Windows)' };

export default function EcosDemo() {
  const [mode, setMode] = useState<Mode>('messages');
  const [from, setFrom] = useState<DeviceId>('phone');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, from: 'laptop', text: 'Did the design notes arrive on your phone?' },
    { id: 2, from: 'phone', text: 'Yes, they are here. Sending the concept frame next.' },
  ]);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const nextId = useRef(3);
  const timers = useRef<Map<number, number>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => window.clearInterval(t));
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  // Clear the progress interval once a simulated file transfer completes.
  useEffect(() => {
    for (const f of files) {
      const timer = timers.current.get(f.id);
      if (timer !== undefined && f.progress >= 100) {
        window.clearInterval(timer);
        timers.current.delete(f.id);
      }
    }
  }, [files]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: nextId.current++, from, text }]);
    setDraft('');
  };

  const sendFile = (file: { name: string; size: string }) => {
    const id = nextId.current++;
    const sender = from;
    setFiles((f) => [...f, { id, name: file.name, size: file.size, from: sender, progress: 0 }]);
    const timer = window.setInterval(() => {
      setFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, progress: Math.min(100, f.progress + 9 + Math.random() * 10) } : f)),
      );
    }, 140);
    timers.current.set(id, timer);
  };

  const done = files.filter((f) => f.progress >= 100).length;
  const pending = files.length - done;

  const reset = () => {
    timers.current.forEach((t) => window.clearInterval(t));
    timers.current.clear();
    setFiles([]);
    setMessages([]);
    setDraft('');
    nextId.current = 1;
  };

  const deviceBubbles = (device: DeviceId) =>
    messages.map((m) => (
      <div key={m.id} className={`flex ${m.from === device ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[0.82rem] leading-snug ${
            m.from === device ? 'rounded-br-md bg-gradient-to-br from-violet to-royal text-white' : 'rounded-bl-md border hairline bg-[color:var(--bg-soft)] text-[color:var(--fg)]'
          }`}
        >
          {m.text}
          <span className={`mt-1 block text-[0.6rem] uppercase tracking-wider ${m.from === device ? 'text-white/65' : 'text-[color:var(--fg-muted)]'}`}>
            {m.from === device ? 'Sent from here' : `From ${DEVICE_LABEL[m.from].split(' ')[0]}`} · simulated
          </span>
        </div>
      </div>
    ));

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-col gap-4 border-b hairline p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div>
          <p className="eyebrow">Interactive concept preview</p>
          <h3 className="mt-1.5 font-display text-xl tracking-tight md:text-2xl">Try the Amethyst Ecos idea</h3>
        </div>
        <div className="flex items-center gap-1 self-start rounded-full border hairline p-1" role="tablist" aria-label="Demo mode">
          {(['messages', 'files'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full px-4 py-2 font-display text-sm font-medium capitalize transition-colors ${
                mode === m ? 'bg-[color:var(--accent)] text-white' : 'text-[color:var(--fg-muted)] hover:text-[color:var(--fg)]'
              }`}
            >
              {m === 'messages' ? 'Messaging' : 'File sharing'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-0 md:grid-cols-2">
        {/* Left column: controls */}
        <div className="flex flex-col gap-5 border-b hairline p-5 md:border-b-0 md:border-r md:p-6">
          <div>
            <p className="eyebrow">Sending device</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Sending device">
              {(['phone', 'laptop'] as DeviceId[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={from === d}
                  onClick={() => setFrom(d)}
                  className={`rounded-xl border px-3 py-2.5 text-left font-display text-sm tracking-tight transition-colors ${
                    from === d ? 'border-[color:var(--accent)] bg-[color:var(--accent)]/12' : 'border-[color:var(--line)] text-[color:var(--fg-muted)] hover:border-[color:var(--accent)]/50'
                  }`}
                >
                  {DEVICE_LABEL[d]}
                </button>
              ))}
            </div>
          </div>

          {mode === 'messages' ? (
            <form onSubmit={sendMessage} className="flex flex-1 flex-col">
              <label htmlFor="demo-draft" className="eyebrow">
                Message
              </label>
              <textarea
                id="demo-draft"
                rows={3}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message and send it to your other device…"
                className="mt-2 w-full resize-none rounded-xl border border-[color:var(--line)] bg-transparent px-4 py-3 text-sm outline-none transition-colors placeholder:text-[color:var(--fg-muted)]/70 focus:border-[color:var(--accent)]"
              />
              <div className="mt-3 flex items-center gap-3">
                <button type="submit" className="btn btn-primary !min-h-[42px]" disabled={!draft.trim()}>
                  Send to your other device
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-1 flex-col">
              <p className="eyebrow">Choose a file to share</p>
              <ul className="mt-3 space-y-2">
                {SAMPLE_FILES.map((f) => (
                  <li key={f.name}>
                    <button
                      type="button"
                      onClick={() => sendFile(f)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[color:var(--line)] px-4 py-3 text-left transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--accent)]/8"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-display text-sm">{f.name}</span>
                        <span className="text-xs text-[color:var(--fg-muted)]">{f.size} · sample file name</span>
                      </span>
                      <span className="shrink-0 text-sm text-[color:var(--accent)]" aria-hidden="true">Share →</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="rounded-xl border hairline px-4 py-3 text-xs leading-relaxed text-[color:var(--fg-muted)]">
            This is a browser simulation for illustration only. It is not an application capture, and it does not send data anywhere. Real screenshots and recordings will replace this preview later.
          </p>
          <button type="button" onClick={reset} className="self-start text-xs text-[color:var(--fg-muted)] underline underline-offset-4 transition-colors hover:text-[color:var(--fg)]">
            Reset the preview
          </button>
        </div>

        {/* Right column: two device panes */}
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 md:p-6">
          {(['phone', 'laptop'] as DeviceId[]).map((device) => (
            <div key={device} className="flex flex-col overflow-hidden rounded-2xl border hairline bg-[color:var(--bg)]/60">
              <div className="flex items-center justify-between border-b hairline px-3.5 py-2.5">
                <span className="font-display text-xs font-medium tracking-tight">{DEVICE_LABEL[device]}</span>
                <span className="flex items-center gap-1.5 text-[0.62rem] uppercase tracking-wider text-[color:var(--fg-muted)]">
                  <span className={`h-1.5 w-1.5 rounded-full ${from === device ? 'bg-cyan' : 'bg-[color:var(--fg-muted)]/40'}`} aria-hidden="true" />
                  {from === device ? 'Sending' : 'Receiving'}
                </span>
              </div>

              {mode === 'messages' ? (
                <div ref={device === 'phone' ? listRef : undefined} className="flex h-[260px] flex-col gap-2.5 overflow-y-auto p-3.5" aria-live="polite">
                  {messages.length === 0 ? (
                    <p className="m-auto max-w-[14rem] text-center text-xs text-[color:var(--fg-muted)]">No messages yet. Write one on the left.</p>
                  ) : (
                    deviceBubbles(device)
                  )}
                </div>
              ) : (
                <div className="flex h-[260px] flex-col gap-2.5 overflow-y-auto p-3.5" aria-live="polite">
                  {files.length === 0 ? (
                    <p className="m-auto max-w-[14rem] text-center text-xs text-[color:var(--fg-muted)]">No files shared yet. Pick a sample file on the left.</p>
                  ) : (
                    files.map((f) => {
                      const isSender = f.from === device;
                      const complete = f.progress >= 100;
                      return (
                        <div key={f.id} className="rounded-xl border hairline bg-[color:var(--bg-soft)] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-xs font-medium">{f.name}</span>
                            <span className="shrink-0 text-[0.62rem] text-[color:var(--fg-muted)]">{f.size}</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[color:var(--fg)]/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet to-cyan transition-[width] duration-150"
                              style={{ width: `${f.progress}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[0.62rem] uppercase tracking-wider text-[color:var(--fg-muted)]">
                            {isSender ? (complete ? 'Sent from here' : `Sending… ${Math.round(f.progress)}%`) : complete ? 'Received on this device' : 'Waiting for transfer…'}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t hairline px-5 py-3 text-xs text-[color:var(--fg-muted)] md:px-6" aria-live="polite">
        <span>{messages.length} message{messages.length === 1 ? '' : 's'} in this demo</span>
        <span>{done} file{done === 1 ? '' : 's'} shared</span>
        {pending > 0 && <span>Sharing in progress…</span>}
      </div>
    </div>
  );
}
