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
    supported: { bg: 'var(--accent)', color: '#141413', label: 'Supported', Icon: CheckCircle2 },
    partial: { bg: 'var(--warn)', color: '#141413', label: 'Partial', Icon: AlertTriangle },
    contradicted: { bg: 'var(--danger)', color: '#141413', label: 'Contradicted', Icon: XCircle },
    unsupported: { bg: 'var(--neutral-badge)', color: 'var(--ink)', label: 'Unsupported', Icon: HelpCircle },
  };
  const s = styles[verdict];
  const Icon = s.Icon;
  return (
    <span
      className={`nb-badge inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wide whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
      style={{
        backgroundColor: s.bg,
        color: s.color,
        borderColor: verdict === 'unsupported' ? 'var(--border)' : '#141413',
      }}
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
      {s.label}
    </span>
  );
}

export function SeverityBadge({ severity, compact = false }: { severity: ConflictSeverity; compact?: boolean }) {
  const styles: Record<ConflictSeverity, { bg: string; color: string; label: string }> = {
    critical: { bg: 'var(--danger)', color: '#141413', label: 'Critical' },
    high: { bg: 'var(--warn)', color: '#141413', label: 'High' },
    medium: { bg: 'var(--info)', color: '#141413', label: 'Medium' },
    low: { bg: 'var(--neutral-badge)', color: 'var(--ink)', label: 'Low' },
  };
  const s = styles[severity];
  return (
    <span
      className={`nb-badge inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wide whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[10.5px]'
      }`}
      style={{
        backgroundColor: s.bg,
        color: s.color,
        borderColor: severity === 'low' ? 'var(--border)' : '#141413',
      }}
    >
      <ShieldAlert className="h-3 w-3" strokeWidth={2.4} />
      {s.label}
    </span>
  );
}

export function DomainTag({ domain }: { domain: RiskDomain }) {
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10.5px] font-semibold border whitespace-nowrap"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-soft)',
        color: 'var(--ink-secondary)',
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
      style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413' }}
      title="AI semantic audit refined the deterministic local NLP verdict"
    >
      <Sparkles className="h-2.5 w-2.5" strokeWidth={2.5} />
      {from} → {to}
    </span>
  );
}

export function ConfidenceMeter({ value }: { value: number }) {
  const color = value >= 80 ? 'var(--accent)' : value >= 60 ? 'var(--warn)' : 'var(--danger)';
  return (
    <div className="flex items-center gap-1.5">
      <div
        className="h-2 w-14 rounded-full border overflow-hidden"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}
      >
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${Math.max(5, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
      <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--ink-muted)' }}>
        {value}%
      </span>
    </div>
  );
}

export function ScoreTile({
  score,
  label,
  detail,
}: {
  score: number;
  label: string;
  detail: string;
}) {
  const badgeBg =
    score >= 75 ? 'var(--accent)' : score >= 48 ? 'var(--pop-yellow)' : 'var(--danger)';

  return (
    <div className="nb-card-flat p-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="font-display text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
          {label}
        </div>
        <div className="mt-1 text-xs font-medium leading-snug" style={{ color: 'var(--ink-secondary)' }}>
          {detail}
        </div>
      </div>
      <div
        className="shrink-0 flex flex-col items-center justify-center w-16 h-16 rounded-lg border-2"
        style={{
          backgroundColor: badgeBg,
          borderColor: '#141413',
          color: '#141413',
          boxShadow: '2px 2px 0 0 var(--shadow-color)',
        }}
      >
        <span className="font-mono text-2xl font-extrabold leading-none">{score}</span>
        <span className="font-mono text-[9px] font-bold opacity-80">/100</span>
      </div>
    </div>
  );
}
