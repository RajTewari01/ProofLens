import type { ReactNode } from 'react';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightValue({
  text,
  value,
  tone = 'danger',
}: {
  text: string;
  value?: string;
  tone?: 'danger' | 'accent' | 'warn';
}) {
  if (!value || value.length < 2) return <>{text}</>;
  const re = new RegExp(`(${escapeRegExp(value.trim())})`, 'gi');
  const parts = text.split(re);
  if (parts.length === 1) return <>{text}</>;

  const bg =
    tone === 'danger'
      ? 'var(--danger)'
      : tone === 'warn'
        ? 'var(--pop-yellow)'
        : 'var(--accent)';

  return (
    <>
      {parts.map((part, i): ReactNode =>
        part.toLowerCase() === value.trim().toLowerCase() ? (
          <mark
            key={i}
            className="inline-block rounded px-1 py-0 font-mono text-[0.92em] font-bold border border-[#141413]"
            style={{
              backgroundColor: bg,
              color: '#141413',
            }}
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
