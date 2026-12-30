import {
  ArrowRight,
  Cpu,
  FilePlus2,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AnalysisResult, AppView, MatterPack } from '../types';
import { DomainTag, ScoreRing, SeverityBadge, VerdictBadge } from './ui/Badges';

interface OverviewViewProps {
  matter: MatterPack;
  result: AnalysisResult;
  onNavigate: (view: AppView) => void;
  onSelectClaim: (claimId: string) => void;
  onSelectConflict: (conflictId: string) => void;
  onOpenByok: () => void;
  onNewMatter: () => void;
}

export function OverviewView({
  matter,
  result,
  onNavigate,
  onSelectClaim,
  onSelectConflict,
  onOpenByok,
  onNewMatter,
}: OverviewViewProps) {
  const { summary, claims, conflicts } = result;
  const totalClaims = claims.length || 1;
  const topConflicts = conflicts.slice(0, 4);
  const flaggedClaims = claims.filter((c) => c.verdict !== 'supported').slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Hero / Matter Banner */}
      <section className="nb-card-lg p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3.5">
              <span
                className="nb-badge inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: summary.engineMode === 'hybrid' ? 'var(--info)' : 'var(--accent)',
                  color: '#111111',
                }}
              >
                <Zap className="h-3 w-3" strokeWidth={2.6} />
                {summary.engineMode === 'hybrid' ? 'Hybrid NLP + BYOK Verified' : 'Zero-Key Local NLP Active'}
              </span>
              <span
                className="border-2 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--pop-purple)', color: '#111111' }}
              >
                {matter.category}
              </span>
              {matter.isSample && (
                <span
                  className="border-2 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--pop-yellow)', color: '#111111' }}
                >
                  Sample Pack
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-[42px] font-bold leading-[1.03] tracking-tight" style={{ color: 'var(--ink)' }}>
              {matter.title}
            </h1>
            <p className="mt-3 text-sm font-medium leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {matter.description}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                onClick={() => onNavigate('claimproof')}
                className="nb-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wide"
                style={{ backgroundColor: 'var(--ink)', color: 'var(--bg-elevated)' }}
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={2.5} />
                Inspect Claims ({claims.length})
              </button>
              <button
                onClick={() => onNavigate('conflictlens')}
                className="nb-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wide"
                style={{ backgroundColor: 'var(--pop-yellow)', color: '#111111', borderColor: '#111111' }}
              >
                <GitCompareArrows className="h-4 w-4" strokeWidth={2.5} />
                Audit Conflicts ({conflicts.length})
              </button>
              <button
                onClick={onOpenByok}
                className="nb-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wide"
                style={{ backgroundColor: 'var(--info)', color: '#111111', borderColor: '#111111' }}
              >
                <Sparkles className="h-4 w-4" strokeWidth={2.5} />
                {summary.engineMode === 'hybrid' ? 'Re-run BYOK' : 'Add BYOK LLM'}
              </button>
              <button
                onClick={onNewMatter}
                className="nb-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wide"
                style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--ink)' }}
              >
                <FilePlus2 className="h-4 w-4" strokeWidth={2.5} />
                Upload Docs
              </button>
            </div>
          </div>

          {/* Chunky Telemetry Block */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 border-[2.5px] shrink-0 lg:w-[276px]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <div className="p-3.5 border-b-[2px] border-r-[2px]" style={{ borderColor: 'var(--border)' }}>
              <div className="font-mono text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                {summary.docCount}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>Docs</div>
            </div>
            <div className="p-3.5 border-b-[2px]" style={{ borderColor: 'var(--border)' }}>
              <div className="font-mono text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                {summary.clauseCount}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>Clauses</div>
            </div>
            <div className="p-3.5 border-r-[2px]" style={{ borderColor: 'var(--border)' }}>
              <div className="font-mono text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                {summary.entityCount}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>Entities</div>
            </div>
            <div className="p-3.5" style={{ backgroundColor: 'var(--accent)', color: '#111111' }}>
              <div className="font-mono text-2xl font-extrabold">
                {summary.nlpRuntimeMs}ms
              </div>
              <div className="font-mono text-[10px] font-bold uppercase">
                {summary.llmRuntimeMs ? `+${(summary.llmRuntimeMs / 1000).toFixed(1)}s LLM` : 'Runtime'}
              </div>
            </div>
          </div>
        </div>

        {/* Score Rings Strip */}
        <div
          className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-6 border-t-[3px] pt-6"
          style={{ borderColor: 'var(--border)' }}
        >
          <ScoreRing
            score={summary.trustScore}
            label="Composite Trust"
            sublabel="58% claim grounding + 42% cross-doc consistency."
          />
          <ScoreRing
            score={summary.groundingScore}
            label="Claim Grounding"
            sublabel={`${summary.claimCounts.supported} ok · ${summary.claimCounts.contradicted} contradicted · ${summary.claimCounts.unsupported} unverified`}
          />
          <ScoreRing
            score={summary.consistencyScore}
            label="Corpus Consistency"
            sublabel={`${summary.conflictCounts.critical} critical · ${summary.conflictCounts.high} high · ${summary.conflictCounts.medium} medium`}
          />
        </div>
      </section>

      {/* Safe Rewrite callout when BYOK ran */}
      {summary.safeRewrite && (
        <section
          className="nb-card p-5"
          style={{ backgroundColor: 'var(--info)', color: '#111111', borderColor: '#111111' }}
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-wider mb-2">
            <Sparkles className="h-4 w-4" strokeWidth={2.5} />
            Verified Safe Rewrite · {summary.llmModel}
            {result.llmChangedCount > 0 && (
              <span className="ml-auto nb-badge px-2 py-0.5 text-[10px]" style={{ backgroundColor: 'var(--pop-yellow)' }}>
                {result.llmChangedCount} delta{result.llmChangedCount === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold leading-relaxed">{summary.safeRewrite}</p>
        </section>
      )}

      {/* Breakdown Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ClaimProof Distribution */}
        <section className="nb-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight" style={{ color: 'var(--ink)' }}>
              ClaimProof Breakdown
            </h2>
            <button
              onClick={() => onNavigate('claimproof')}
              className="nb-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] uppercase"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
            >
              Open <ArrowRight className="h-3 w-3" strokeWidth={2.6} />
            </button>
          </div>

          <div
            className="flex h-5 w-full overflow-hidden border-[2.5px] mb-4"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border)' }}
          >
            {summary.claimCounts.supported > 0 && (
              <div
                style={{
                  width: `${(summary.claimCounts.supported / totalClaims) * 100}%`,
                  backgroundColor: 'var(--accent)',
                  borderRight: '2px solid var(--border)',
                }}
              />
            )}
            {summary.claimCounts.partial > 0 && (
              <div
                style={{
                  width: `${(summary.claimCounts.partial / totalClaims) * 100}%`,
                  backgroundColor: 'var(--warn)',
                  borderRight: '2px solid var(--border)',
                }}
              />
            )}
            {summary.claimCounts.contradicted > 0 && (
              <div
                style={{
                  width: `${(summary.claimCounts.contradicted / totalClaims) * 100}%`,
                  backgroundColor: 'var(--danger)',
                  borderRight: '2px solid var(--border)',
                }}
              />
            )}
            {summary.claimCounts.unsupported > 0 && (
              <div
                style={{
                  width: `${(summary.claimCounts.unsupported / totalClaims) * 100}%`,
                  backgroundColor: 'var(--neutral-badge)',
                }}
              />
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
            {([
              ['Supported', summary.claimCounts.supported, 'var(--accent)', '#111111'],
              ['Partial', summary.claimCounts.partial, 'var(--warn)', '#111111'],
              ['Contradicted', summary.claimCounts.contradicted, 'var(--danger)', '#111111'],
              ['Unsupported', summary.claimCounts.unsupported, 'var(--bg-subtle)', 'var(--ink)'],
            ] as const).map(([label, count, bg, fg]) => (
              <div
                key={label}
                className="border-2 px-2.5 py-2"
                style={{ borderColor: 'var(--border)', backgroundColor: bg, color: fg }}
              >
                <div className="font-mono text-[10px] font-bold uppercase">{label}</div>
                <div className="font-mono text-xl font-extrabold mt-0.5">{count}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-widest" style={{ color: 'var(--ink-muted)' }}>
              Flagged AI Claims
            </div>
            {flaggedClaims.length === 0 ? (
              <div className="text-xs font-medium py-3" style={{ color: 'var(--ink-muted)' }}>
                Every extracted claim is supported by source evidence.
              </div>
            ) : (
              flaggedClaims.map((c) => (
                <button
                  key={c.claim.id}
                  onClick={() => onSelectClaim(c.claim.id)}
                  className="nb-card-interactive w-full p-3 text-left"
                  style={{ backgroundColor: 'var(--bg)' }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <VerdictBadge verdict={c.verdict} compact />
                    <span className="font-mono text-[10.5px] font-bold" style={{ color: 'var(--ink-muted)' }}>
                      #{c.claim.index} · {c.confidence}%
                    </span>
                  </div>
                  <div className="text-xs font-semibold line-clamp-2 leading-relaxed" style={{ color: 'var(--ink)' }}>
                    {c.claim.text}
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* ConflictLens Highlights */}
        <section className="nb-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight" style={{ color: 'var(--ink)' }}>
              Top Cross-Doc Conflicts
            </h2>
            <button
              onClick={() => onNavigate('conflictlens')}
              className="nb-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] uppercase"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
            >
              All ({conflicts.length}) <ArrowRight className="h-3 w-3" strokeWidth={2.6} />
            </button>
          </div>

          <div className="space-y-3">
            {topConflicts.length === 0 ? (
              <div className="text-xs font-medium py-6 text-center" style={{ color: 'var(--ink-muted)' }}>
                No cross-document contradictions found. Add 2+ documents to audit conflicts.
              </div>
            ) : (
              topConflicts.map((cf) => (
                <button
                  key={cf.id}
                  onClick={() => onSelectConflict(cf.id)}
                  className="nb-card-interactive w-full p-3.5 text-left"
                  style={{ backgroundColor: 'var(--bg)' }}
                >
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <SeverityBadge severity={cf.severity} compact />
                    <DomainTag domain={cf.domain} />
                    <span
                      className="ml-auto border-2 px-1.5 py-0.5 font-mono text-[10.5px] font-extrabold"
                      style={{
                        backgroundColor: 'var(--pop-yellow)',
                        borderColor: '#111111',
                        color: '#111111',
                      }}
                    >
                      {cf.differenceHighlight}
                    </span>
                  </div>
                  <div className="text-xs font-bold" style={{ color: 'var(--ink)' }}>
                    {cf.title}
                  </div>
                  <div className="mt-1 font-mono text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
                    {cf.sideA.docTitle} ↔ {cf.sideB.docTitle}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Pipeline architecture strip */}
          <div
            className="mt-5 flex items-center gap-3 border-[2.5px] p-3 text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center border-2"
              style={{ backgroundColor: 'var(--accent)', borderColor: '#111111', color: '#111111' }}
            >
              <Cpu className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <span>
              <strong>TWO-PASS ENGINE:</strong> Deterministic BM25 + entity NLP runs locally in {summary.nlpRuntimeMs} ms. Optional BYOK LLM audits compact snippets for legal nuance.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
