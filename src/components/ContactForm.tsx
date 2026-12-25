import { useMemo, useState } from 'react';

type Topic = { id: string; label: string; description: string };

type Props = {
  topics: readonly Topic[];
  emails: Partial<Record<string, string>>;
  note: string;
};

type Status = 'idle' | 'invalid' | 'ready';

export default function ContactForm({ topics, emails, note }: Props) {
  const [topic, setTopic] = useState(topics[0]?.id ?? 'general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const activeTopic = topics.find((t) => t.id === topic) ?? topics[0];
  const address = emails[topic] || emails.general || '';
  const composed = useMemo(
    () => `Topic: ${activeTopic?.label ?? ''}\nFrom: ${name} <${email}>\n\n${message}`,
    [activeTopic, name, email, message],
  );
  const mailto = address
    ? `mailto:${address}?subject=${encodeURIComponent(`[${activeTopic?.label ?? 'Inquiry'}] ${name}`)}&body=${encodeURIComponent(message)}`
    : '';

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (message.trim().length < 10) next.message = 'Please write at least 10 characters.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setStatus('invalid');
      return;
    }
    // No backend is connected: we compose the message and show an honest state.
    setStatus('ready');
    setCopied(false);
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(composed);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const reset = () => {
    setStatus('idle');
    setMessage('');
    setErrors({});
  };

  const field =
    'w-full rounded-xl border bg-transparent px-4 py-3 text-[0.95rem] text-[color:var(--fg)] placeholder:text-[color:var(--fg-muted)]/70 outline-none transition-colors focus:border-[color:var(--accent)]';
  const border = (key: string) => (errors[key] ? 'border-rose' : 'border-[color:var(--line)]');

  if (status === 'ready') {
    return (
      <div className="panel p-6 md:p-8" role="status" aria-live="polite">
        <span className="pill">
          <span className="pill-dot" aria-hidden="true" />
          Not sent
        </span>
        <h3 className="display mt-5 text-3xl md:text-4xl">Your message is ready, but it was not sent.</h3>
        <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-[color:var(--fg-muted)]">
          This website does not have a connected contact backend yet, so it cannot deliver messages. {note}
        </p>

        {address ? (
          <a href={mailto} className="btn btn-primary mt-6">
            Open your email app to send it
          </a>
        ) : (
          <p className="mt-5 rounded-xl border hairline px-4 py-3 text-sm text-[color:var(--fg-muted)]">
            No official email address is configured for this topic yet. Copy your message below and keep it. It will be easy to send once an address is published.
          </p>
        )}

        <details className="faq mt-6 rounded-2xl border hairline" open>
          <summary className="flex items-center justify-between gap-3 px-4 py-3 font-display text-sm">
            Your composed message
            <span className="faq-icon text-lg leading-none text-[color:var(--accent)]" aria-hidden="true">+</span>
          </summary>
          <div className="faq-body">
            <div>
              <pre className="whitespace-pre-wrap break-words px-4 pb-2 font-sans text-sm text-[color:var(--fg-muted)]">{composed}</pre>
            </div>
          </div>
        </details>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={copyMessage}>
            {copied ? 'Message copied' : 'Copy message'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={reset}>
            Write another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="panel p-6 md:p-8" onSubmit={onSubmit} noValidate>
      <fieldset>
        <legend className="eyebrow">What is this about?</legend>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {topics.map((t) => {
            const active = topic === t.id;
            return (
              <label
                key={t.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  active ? 'border-[color:var(--accent)] bg-[color:var(--accent)]/10' : 'border-[color:var(--line)] hover:border-[color:var(--accent)]/50'
                }`}
              >
                <input
                  type="radio"
                  name="topic"
                  value={t.id}
                  checked={active}
                  onChange={() => setTopic(t.id)}
                  className="mt-1 h-4 w-4 accent-[color:var(--accent)]"
                />
                <span>
                  <span className="block font-display text-[0.98rem] font-medium tracking-tight">{t.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[color:var(--fg-muted)]">{t.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="eyebrow !tracking-[0.14em]">
            Your name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'err-name' : undefined}
            placeholder="Name"
            className={`${field} mt-2 ${border('name')}`}
          />
          {errors.name && (
            <p id="err-name" className="mt-1.5 text-xs text-rose">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="contact-email" className="eyebrow !tracking-[0.14em]">
            Your email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'err-email' : undefined}
            placeholder="you@example.com"
            className={`${field} mt-2 ${border('email')}`}
          />
          {errors.email && (
            <p id="err-email" className="mt-1.5 text-xs text-rose">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="contact-message" className="eyebrow !tracking-[0.14em]">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? 'err-message' : 'msg-hint'}
          placeholder={`Tell us about your ${activeTopic?.label.toLowerCase() ?? 'question'}…`}
          className={`${field} mt-2 resize-y ${border('message')}`}
        />
        {errors.message ? (
          <p id="err-message" className="mt-1.5 text-xs text-rose">
            {errors.message}
          </p>
        ) : (
          <p id="msg-hint" className="mt-1.5 text-xs text-[color:var(--fg-muted)]">
            This form does not send messages yet. It prepares your message so you can send it when official contact details are published.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary">
          Prepare message
        </button>
        <p className="text-xs text-[color:var(--fg-muted)]">No account needed. Nothing is stored on this website.</p>
      </div>
    </form>
  );
}
