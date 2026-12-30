import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Grid,
  Minus,
  Sparkles,
} from 'lucide-react';
import {
  CONFLICT_TYPE_LABELS,
  DOMAIN_LABELS,
  type AnalysisResult,
  type ConflictSeverity,
} from '../types';
import {
  ConfidenceMeter,
  DomainTag,
  LlmDeltaBadge,
  SeverityBadge,
} from './ui/Badges';
import { HighlightValue } from './ui/HighlightText';

interface ConflictLensViewProps {
  result: AnalysisResult;
  selectedConflictId: string | null;
  onSelectConflict: (id: string) => void;
}

export function ConflictLensView({
  result,
  selectedConflictId,
  onSelectConflict,
}: ConflictLensViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | ConflictSeverity>('all');
  const [docPairFilter, setDocPairFilter] = useState<string>('all');
  const [showMatrix, setShowMatrix] = useState(true);

  const docPairs = useMemo(() => {
    const set = new Set<string>();
    for (const cf of result.conflicts) {
      const pair = [cf.sideA.docTitle, cf.sideB.docTitle].sort().join('  ↔  ');
      set.add(pair);
    }
    return Array.from(set);
  }, [result.conflicts]);

  const filtered = useMemo(() => {
    return result.conflicts.filter((cf) => {
      if (severityFilter !== 'all' && cf.severity !== severityFilter) return false;
      if (docPairFilter !== 'all') {
        const pair = [cf.sideA.docTitle, cf.sideB.docTitle].sort().join('  ↔  ');
        if (pair !== docPairFilter) return false;
      }
      return true;
    });
  }, [result.conflicts, severityFilter, docPairFilter]);

  const { coverageMatrix } = result;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['all', `All (${result.conflicts.length})`, 'var(--bg-elevated)'],
            ['critical', `Critical (${result.summary.conflictCounts.critical})`, 'var(--danger)'],
            ['high', `High (${result.summary.conflictCounts.high})`, 'var(--warn)'],
            ['medium', `Medium (${result.summary.conflictCounts.medium})`, 'var(--info)'],
          ] as const).map(([key, label, tint]) => {
            const active = severityFilter === key;
            return (
              <button
                key={key}
                onClick={() => setSeverityFilter(key)}
                className="nb-btn px-3 py-1 font-mono text-[11px] uppercase"
                style={{
                  backgroundColor: active ? 'var(--ink)' : tint,
                  color: active ? 'var(--bg-elevated)' : key === 'all' ? 'var(--ink)' : '#111111',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {docPairs.length > 1 && (
            <select
              value={docPairFilter}
              onChange={(e) => setDocPairFilter(e.target.value)}
              className="nb-input px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer"
            >
              <option value="all">ALL PAIRS</option>
              {docPairs.map((pair) => (
                <option key={pair} value={pair}>
                  {pair}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => setShowMatrix((m) => !m)}
            className="nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase"
            style={{
              backgroundColor: showMatrix ? 'var(--pop-yellow)' : 'var(--bg-elevated)',
              color: showMatrix ? '#111111' : 'var(--ink)',
            }}
          >
            <Grid className="h-3.5 w-3.5" strokeWidth={2.5} />
            Matrix
          </button>
        </div>
      </div>

      {/* Domain Coverage Heatmap */}
      {showMatrix && coverageMatrix.domains.length > 0 && coverageMatrix.docs.length > 0 && (
        <section className="nb-card overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] px-5 py-3.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-tight" style={{ color: 'var(--ink)' }}>
                Risk Domain Coverage Matrix
              </h2>
              <p className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Instantly spot missing protections and cross-document contradictions.
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px] font-bold uppercase" style={{ color: 'var(--ink)' }}>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 border-2 border-[#111111]" style={{ backgroundColor: 'var(--accent)' }} /> Covered</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 border-2 border-[#111111]" style={{ backgroundColor: 'var(--danger)' }} /> Conflict</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 border-2" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }} /> Missing</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-[2.5px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
                  <th className="px-4 py-2.5 text-left font-mono text-[10.5px] font-extrabold uppercase tracking-wider border-r-2" style={{ color: 'var(--ink)', borderColor: 'var(--border)' }}>
                    Domain
                  </th>
                  {coverageMatrix.docs.map((d) => (
                    <th key={d.id} className="px-4 py-2.5 text-center font-display font-bold text-xs max-w-[210px] border-r-2 last:border-r-0" style={{ color: 'var(--ink)', borderColor: 'var(--border)' }}>
                      <span className="block truncate">{d.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coverageMatrix.domains.map((domain) => (
                  <tr key={domain} className="border-b-2 last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-2 font-bold whitespace-nowrap border-r-2" style={{ color: 'var(--ink)', borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}>
                      {DOMAIN_LABELS[domain]}
                    </td>
                    {coverageMatrix.docs.map((doc) => {
                      const cell = coverageMatrix.cells[`${doc.id}::${domain}`];
                      if (!cell) return <td key={doc.id} />;
                      const style =
                        cell.status === 'conflict'
                          ? { bg: 'var(--danger)', color: '#111111', Icon: AlertCircle, label: `${cell.conflictCount} CONFLICT` }
                          : cell.status === 'covered'
                            ? { bg: 'var(--accent)', color: '#111111', Icon: Check, label: `${cell.clauseCount} CLAUSE${cell.clauseCount === 1 ? '' : 'S'}` }
                            : { bg: 'var(--bg-elevated)', color: 'var(--ink-muted)', Icon: Minus, label: 'MISSING' };
                      const Icon = style.Icon;
                      return (
                        <td
                          key={doc.id}
                          className="px-2 py-2 text-center border-r-2 last:border-r-0"
                          style={{ borderColor: 'var(--border)', backgroundColor: style.bg, color: style.color }}
                        >
                          <span className="inline-flex items-center justify-center gap-1 font-mono text-[10.5px] font-bold">
                            <Icon className="h-3 w-3" strokeWidth={2.6} />
                            {style.label}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Side-by-Side Conflict Cards */}
      {filtered.length === 0 ? (
        <div className="nb-card p-10 text-center text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
          {result.parsedDocs.length < 2
            ? 'Add at least 2 documents in the Documents tab to run cross-document contradiction auditing.'
            : 'No conflicts match your current filter.'}
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((cf) => {
            const highlighted = selectedConflictId === cf.id;
            const delta = cf.refinedByLlm && cf.nlpSeverity !== cf.severity;
            return (
              <article
                key={cf.id}
                onClick={() => onSelectConflict(cf.id)}
                className="nb-card overflow-hidden transition cursor-pointer print-break"
                style={{
                  boxShadow: highlighted ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
                  transform: highlighted ? 'translate(-2px, -2px)' : undefined,
                }}
              >
                {/* Header */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] px-5 py-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={cf.severity} />
                    <DomainTag domain={cf.domain} />
                    <span className="font-mono text-[10.5px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
                      {CONFLICT_TYPE_LABELS[cf.type]}
                    </span>
                    {delta && <LlmDeltaBadge from={cf.nlpSeverity} to={cf.severity} />}
                    {cf.refinedByLlm && !delta && (
                      <span
                        className="nb-badge inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                        style={{ backgroundColor: 'var(--info)', color: '#111111' }}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        BYOK verified
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="nb-badge px-2.5 py-1 font-mono text-[11px] font-extrabold"
                      style={{ backgroundColor: 'var(--pop-yellow)', color: '#111111' }}
                    >
                      {cf.differenceHighlight}
                    </span>
                    <ConfidenceMeter value={cf.confidence} />
                  </div>
                </div>

                {/* Title + Summary */}
                <div className="px-5 pt-4 pb-3">
                  <h3 className="font-display text-lg font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                    {cf.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {cf.summary}
                  </p>
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 px-5 pb-4">
                  <div
                    className="border-[2.5px] p-3.5"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b-2" style={{ borderColor: 'var(--border)' }}>
                      <span className="font-display text-xs font-bold truncate uppercase" style={{ color: 'var(--ink)' }}>
                        {cf.sideA.docTitle}
                      </span>
                      <span className="font-mono text-[10px] font-bold shrink-0" style={{ color: 'var(--ink-muted)' }}>
                        {cf.sideA.sectionTitle}
                      </span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      “<HighlightValue text={cf.sideA.text} value={cf.sideA.highlightValue} tone="danger" />”
                    </p>
                  </div>

                  <div
                    className="border-[2.5px] p-3.5"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b-2" style={{ borderColor: 'var(--border)' }}>
                      <span className="font-display text-xs font-bold truncate uppercase" style={{ color: 'var(--ink)' }}>
                        {cf.sideB.docTitle}
                      </span>
                      <span className="font-mono text-[10px] font-bold shrink-0" style={{ color: 'var(--ink-muted)' }}>
                        {cf.sideB.sectionTitle}
                      </span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      “<HighlightValue text={cf.sideB.text} value={cf.sideB.highlightValue} tone="warn" />”
                    </p>
                  </div>
                </div>

                {/* Recommendation strip */}
                <div
                  className="border-t-[2.5px] px-5 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                >
                  <span className="font-mono uppercase font-extrabold mr-1.5">Redline Action:</span>
                  {cf.recommendation}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
