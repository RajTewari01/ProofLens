import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  DOMAIN_LABELS,
  type ClaimVerdict,
  type ConflictSeverity,
  type RiskDomain,
} from '../../types';

export function VerdictBadge({ verdict, compact = false }: { verdict: ClaimVerdict; compact?: boolean }) {
  const styles: Record<ClaimVerdict, { bg: string; color: string; label: string; Icon: typeof CheckCircle2 }> = {
    supported: { bg: 'var(--accent)', color: '#111111', label: 'Supported', Icon: CheckCircle2 },
    partial: { bg: 'var(--warn)', color: '#111111', label: 'Partial', Icon: AlertTriangle },
    contradicted: { bg: 'var(--danger)', color: '#111111', label: 'Contradicted', Icon: XCircle },
    unsupported: { bg: 'var(--neutral-badge)', color: 'var(--ink)', label: 'Unsupported', Icon: HelpCircle },
  };
  const s = styles[verdict];
  const Icon = s.Icon;
  return (
    <span
      className={`nb-badge inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.5} />
      {s.label}
    </span>
  );
}

export function SeverityBadge({ severity, compact = false }: { severity: ConflictSeverity; compact?: boolean }) {
  const styles: Record<ConflictSeverity, { bg: string; color: string; label: string }> = {
    critical: { bg: 'var(--danger)', color: '#111111', label: 'Critical' },
    high: { bg: 'var(--warn)', color: '#111111', label: 'High' },
    medium: { bg: 'var(--info)', color: '#111111', label: 'Medium' },
    low: { bg: 'var(--neutral-badge)', color: 'var(--ink)', label: 'Low' },
  };
  const s = styles[severity];
  return (
    <span
      className={`nb-badge inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wider whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[10.5px]'
      }`}
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      <ShieldAlert className="h-3 w-3" strokeWidth={2.5} />
      {s.label}
    </span>
  );
}

export function DomainTag({ domain }: { domain: RiskDomain }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wide border-2 whitespace-nowrap"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border)',
        color: 'var(--ink)',
      }}
    >
      {DOMAIN_LABELS[domain]}
    </span>
  );
}

export function LlmDeltaBadge({ from, to }: { from: string; to: string }) {
  return (
    <span
      className="nb-badge inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap"
      style={{ backgroundColor: 'var(--pop-yellow)', color: '#111111' }}
      title="BYOK semantic pass refined the deterministic local NLP verdict"
    >
      <Sparkles className="h-3 w-3" strokeWidth={2.5} />
      {from} → {to}
    </span>
  );
}

export function ConfidenceMeter({ value }: { value: number }) {
  const color = value >= 80 ? 'var(--accent)' : value >= 60 ? 'var(--warn)' : 'var(--danger)';
  return (
    <div className="flex items-center gap-2">
      <div
        className="h-3 w-16 border-2 overflow-hidden"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${Math.max(4, Math.min(100, value))}%`,
            backgroundColor: color,
            borderRight: value < 100 ? '2px solid var(--border)' : 'none',
          }}
        />
      </div>
      <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--ink)' }}>
        {value}%
      </span>
    </div>
  );
}

export function ScoreRing({
  score,
  label,
  sublabel,
  size = 104,
}: {
  score: number;
  label: string;
  sublabel: string;
  size?: number;
}) {
  const stroke = 10;
  const r = (size - stroke - 4) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = c - (clamped / 100) * c;
  const fillBg =
    clamped >= 75 ? 'var(--accent)' : clamped >= 48 ? 'var(--pop-yellow)' : 'var(--danger)';

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative shrink-0 border-[2.5px] flex items-center justify-center"
        style={{
          width: size,
          height: size,
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <svg width={size - 12} height={size - 12} className="-rotate-90">
          <circle
            cx={(size - 12) / 2}
            cy={(size - 12) / 2}
            r={r - 4}
            fill="none"
            stroke="var(--bg-muted)"
            strokeWidth={stroke}
          />
          <circle
            cx={(size - 12) / 2}
            cy={(size - 12) / 2}
            r={r - 4}
            fill="none"
            stroke="var(--border)"
            strokeWidth={stroke + 3}
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
          <circle
            cx={(size - 12) / 2}
            cy={(size - 12) / 2}
            r={r - 4}
            fill="none"
            stroke={fillBg}
            strokeWidth={stroke - 1}
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-extrabold leading-none" style={{ color: 'var(--ink)' }}>
            {clamped}
          </span>
          <span className="font-mono text-[9.5px] font-bold uppercase mt-0.5" style={{ color: 'var(--ink-muted)' }}>
            /100
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="font-display text-base font-bold uppercase tracking-tight" style={{ color: 'var(--ink)' }}>
          {label}
        </div>
        <div className="text-xs font-medium leading-snug mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
          {sublabel}
        </div>
      </div>
    </div>
  );
}
