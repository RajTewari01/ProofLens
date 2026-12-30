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
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', `All (${result.conflicts.length})`],
            ['critical', `Critical (${result.summary.conflictCounts.critical})`],
            ['high', `High (${result.summary.conflictCounts.high})`],
            ['medium', `Medium (${result.summary.conflictCounts.medium})`],
          ] as const).map(([key, label]) => {
            const active = severityFilter === key;
            return (
              <button
                key={key}
                onClick={() => setSeverityFilter(key)}
                className="rounded-lg border-2 px-3 py-1 font-mono text-[11px] font-bold cursor-pointer transition"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: active ? 'var(--pop-yellow)' : 'var(--bg-elevated)',
                  color: active ? '#141413' : 'var(--ink-secondary)',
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
              className="nb-input px-2.5 py-1.5 font-mono text-[11px] font-semibold cursor-pointer"
            >
              <option value="all">All document pairs</option>
              {docPairs.map((pair) => (
                <option key={pair} value={pair}>
                  {pair}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => setShowMatrix((m) => !m)}
            className="nb-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            style={{
              backgroundColor: showMatrix ? 'var(--pop-yellow)' : 'var(--bg-elevated)',
              color: showMatrix ? '#141413' : 'var(--ink)',
            }}
          >
            <Grid className="h-3.5 w-3.5" />
            Coverage Matrix
          </button>
        </div>
      </div>

      {/* Domain Coverage Matrix */}
      {showMatrix && coverageMatrix.domains.length > 0 && coverageMatrix.docs.length > 0 && (
        <section className="nb-card overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b-2 px-5 py-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <div>
              <h2 className="font-display text-sm font-bold" style={{ color: 'var(--ink)' }}>
                Risk Domain Coverage Matrix
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                Spot missing protections and conflicting clauses across all documents.
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px] font-bold" style={{ color: 'var(--ink)' }}>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-[#141413]" style={{ backgroundColor: 'var(--accent)' }} /> Covered</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-[#141413]" style={{ backgroundColor: 'var(--danger)' }} /> Conflict</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }} /> Missing</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
                  <th className="px-4 py-2 text-left font-mono text-[10.5px] font-bold uppercase border-r" style={{ color: 'var(--ink-muted)', borderColor: 'var(--border-soft)' }}>
                    Domain
                  </th>
                  {coverageMatrix.docs.map((d) => (
                    <th key={d.id} className="px-4 py-2 text-center font-display font-bold text-xs max-w-[200px] border-r last:border-r-0" style={{ color: 'var(--ink)', borderColor: 'var(--border-soft)' }}>
                      <span className="block truncate">{d.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coverageMatrix.domains.map((domain) => (
                  <tr key={domain} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-soft)' }}>
                    <td className="px-4 py-2 font-semibold whitespace-nowrap border-r" style={{ color: 'var(--ink)', borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-subtle)' }}>
                      {DOMAIN_LABELS[domain]}
                    </td>
                    {coverageMatrix.docs.map((doc) => {
                      const cell = coverageMatrix.cells[`${doc.id}::${domain}`];
                      if (!cell) return <td key={doc.id} />;
                      const style =
                        cell.status === 'conflict'
                          ? { bg: 'var(--danger-soft)', color: 'var(--ink)', Icon: AlertCircle, label: `${cell.conflictCount} conflict` }
                          : cell.status === 'covered'
                            ? { bg: 'var(--accent-soft)', color: 'var(--ink)', Icon: Check, label: `${cell.clauseCount} clause${cell.clauseCount === 1 ? '' : 's'}` }
                            : { bg: 'transparent', color: 'var(--ink-muted)', Icon: Minus, label: 'Missing' };
                      const Icon = style.Icon;
                      return (
                        <td
                          key={doc.id}
                          className="px-2 py-2 text-center border-r last:border-r-0"
                          style={{ borderColor: 'var(--border-soft)', backgroundColor: style.bg, color: style.color }}
                        >
                          <span className="inline-flex items-center justify-center gap-1 font-mono text-[10.5px] font-semibold">
                            <Icon className="h-3 w-3" />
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
        <div className="nb-card-flat p-10 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
          {result.parsedDocs.length < 2
            ? 'Add at least 2 documents in Sources & Graph to audit cross-document conflicts.'
            : 'No conflicts match this filter.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((cf) => {
            const highlighted = selectedConflictId === cf.id;
            const delta = cf.refinedByLlm && cf.nlpSeverity !== cf.severity;
            return (
              <article
                key={cf.id}
                onClick={() => onSelectConflict(cf.id)}
                className="nb-card overflow-hidden transition cursor-pointer print-break"
                style={{
                  boxShadow: highlighted ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b-2 px-5 py-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={cf.severity} />
                    <DomainTag domain={cf.domain} />
                    <span className="font-mono text-[10.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                      {CONFLICT_TYPE_LABELS[cf.type]}
                    </span>
                    {delta && <LlmDeltaBadge from={cf.nlpSeverity} to={cf.severity} />}
                    {cf.refinedByLlm && !delta && (
                      <span
                        className="nb-badge inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold"
                        style={{ backgroundColor: 'var(--info)', color: '#141413' }}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        AI verified
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="nb-badge px-2.5 py-0.5 font-mono text-[11px] font-bold"
                      style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413' }}
                    >
                      {cf.differenceHighlight}
                    </span>
                    <ConfidenceMeter value={cf.confidence} />
                  </div>
                </div>

                <div className="px-5 pt-4 pb-3">
                  <h3 className="font-display text-base font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                    {cf.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {cf.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 px-5 pb-4">
                  <div
                    className="rounded-lg border-2 p-3.5"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b" style={{ borderColor: 'var(--border-soft)' }}>
                      <span className="font-display text-xs font-bold truncate" style={{ color: 'var(--ink)' }}>
                        {cf.sideA.docTitle}
                      </span>
                      <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--ink-muted)' }}>
                        {cf.sideA.sectionTitle}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      “<HighlightValue text={cf.sideA.text} value={cf.sideA.highlightValue} tone="danger" />”
                    </p>
                  </div>

                  <div
                    className="rounded-lg border-2 p-3.5"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b" style={{ borderColor: 'var(--border-soft)' }}>
                      <span className="font-display text-xs font-bold truncate" style={{ color: 'var(--ink)' }}>
                        {cf.sideB.docTitle}
                      </span>
                      <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--ink-muted)' }}>
                        {cf.sideB.sectionTitle}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      “<HighlightValue text={cf.sideB.text} value={cf.sideB.highlightValue} tone="warn" />”
                    </p>
                  </div>
                </div>

                <div
                  className="border-t-2 px-5 py-2.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                >
                  <strong className="font-mono uppercase text-[10.5px] mr-1.5">Redline Action:</strong>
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
