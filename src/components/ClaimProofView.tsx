import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  REASON_LABELS,
  type AnalysisResult,
  type ClaimVerdict,
  type MatterPack,
} from '../types';
import {
  ConfidenceMeter,
  LlmDeltaBadge,
  VerdictBadge,
} from './ui/Badges';

interface ClaimProofViewProps {
  matter: MatterPack;
  result: AnalysisResult;
  selectedClaimId: string | null;
  onSelectClaim: (id: string) => void;
  onUpdateAiResponse: (text: string) => void;
  onOpenByok: () => void;
}

export function ClaimProofView({
  matter,
  result,
  selectedClaimId,
  onSelectClaim,
  onUpdateAiResponse,
  onOpenByok,
}: ClaimProofViewProps) {
  const [filter, setFilter] = useState<'all' | ClaimVerdict>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeDocTab, setActiveDocTab] = useState<string | null>(null);
  const highlightRef = useRef<HTMLElement | null>(null);

  const filteredClaims = useMemo(() => {
    if (filter === 'all') return result.claims;
    return result.claims.filter((c) => c.verdict === filter);
  }, [result.claims, filter]);

  const activeClaim = useMemo(() => {
    return (
      result.claims.find((c) => c.claim.id === selectedClaimId) ??
      filteredClaims[0] ??
      result.claims[0] ??
      null
    );
  }, [result.claims, filteredClaims, selectedClaimId]);

  const topEvidence = activeClaim?.evidence[0] ?? null;

  useEffect(() => {
    if (topEvidence) {
      setActiveDocTab(topEvidence.docId);
    } else if (result.parsedDocs.length > 0 && !activeDocTab) {
      setActiveDocTab(result.parsedDocs[0].doc.id);
    }
  }, [topEvidence?.clauseId, topEvidence?.docId, result.parsedDocs.length]);

  useEffect(() => {
    if (highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeClaim?.claim.id, activeDocTab]);

  const viewingParsedDoc =
    result.parsedDocs.find((p) => p.doc.id === activeDocTab) ?? result.parsedDocs[0] ?? null;

  const matchingEvidenceInDoc = useMemo(() => {
    if (!activeClaim || !viewingParsedDoc) return null;
    return activeClaim.evidence.find((e) => e.docId === viewingParsedDoc.doc.id) ?? null;
  }, [activeClaim, viewingParsedDoc]);

  const renderHighlightedDoc = () => {
    if (!viewingParsedDoc) {
      return (
        <div className="p-8 text-center text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
          Upload at least one source document to inspect inline citations.
        </div>
      );
    }
    const content = viewingParsedDoc.doc.content;
    if (!matchingEvidenceInDoc) {
      return (
        <pre className="whitespace-pre-wrap font-sans text-[13px] leading-[1.72]" style={{ color: 'var(--ink-secondary)' }}>
          {content}
        </pre>
      );
    }

    const start = Math.max(0, Math.min(content.length, matchingEvidenceInDoc.startOffset));
    const end = Math.max(start, Math.min(content.length, matchingEvidenceInDoc.endOffset));
    const before = content.slice(0, start);
    const hit = content.slice(start, end);
    const after = content.slice(end);

    const markBg =
      activeClaim?.verdict === 'contradicted'
        ? 'var(--danger)'
        : activeClaim?.verdict === 'partial'
          ? 'var(--pop-yellow)'
          : 'var(--accent)';

    return (
      <div className="whitespace-pre-wrap font-sans text-[13px] leading-[1.75]" style={{ color: 'var(--ink-secondary)' }}>
        <span>{before}</span>
        <mark
          ref={highlightRef}
          key={`${activeClaim?.claim.id}-${matchingEvidenceInDoc.clauseId}`}
          className="evidence-pulse inline px-1 py-0.5 font-semibold border-2"
          style={{
            backgroundColor: markBg,
            borderColor: '#111111',
            color: '#111111',
          }}
        >
          {hit}
        </mark>
        <span>{after}</span>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Editable AI Response Panel */}
      <section className="nb-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="flex h-7 w-7 items-center justify-center border-2"
              style={{ backgroundColor: 'var(--pop-yellow)', borderColor: '#111111', color: '#111111' }}
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={2.6} />
            </span>
            <span className="font-display text-sm font-bold uppercase tracking-tight" style={{ color: 'var(--ink)' }}>
              {matter.aiResponseTitle}
            </span>
            <span
              className="border-2 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              {result.claims.length} claims
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenByok}
              className="nb-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] uppercase"
              style={{ backgroundColor: 'var(--info)', color: '#111111', borderColor: '#111111' }}
            >
              <Sparkles className="h-3 w-3" strokeWidth={2.5} />
              {result.summary.engineMode === 'hybrid' ? 'BYOK Active' : 'Run BYOK'}
            </button>
            <button
              onClick={() => setEditorOpen((o) => !o)}
              className="nb-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] uppercase"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
            >
              {editorOpen ? 'Hide Editor' : 'Edit AI Text'}
              {editorOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        {editorOpen && (
          <div className="border-t-[2.5px] px-5 py-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}>
            <textarea
              value={matter.aiResponse}
              onChange={(e) => onUpdateAiResponse(e.target.value)}
              rows={6}
              placeholder="Paste any AI-generated summary, legal answer, or research brief here. ProofLens splits it into atomic claims and re-verifies every sentence locally in real time…"
              className="nb-input w-full p-3.5 text-xs font-medium leading-relaxed resize-y"
            />
            <p className="mt-2 font-mono text-[10.5px] font-bold uppercase" style={{ color: 'var(--ink-muted)' }}>
              Live re-verification runtime: {result.summary.nlpRuntimeMs} ms
            </p>
          </div>
        )}
      </section>

      {/* Safe Rewrite Banner */}
      {result.summary.safeRewrite && (
        <div
          className="nb-card px-4 py-3 text-xs font-semibold leading-relaxed"
          style={{ backgroundColor: 'var(--info)', color: '#111111', borderColor: '#111111' }}
        >
          <span className="font-mono font-extrabold uppercase tracking-wider text-[10.5px] mr-2">
            Verified Safe Rewrite:
          </span>
          {result.summary.safeRewrite}
        </div>
      )}

      {/* Split-Pane Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Claim List */}
        <div className="lg:col-span-6 space-y-3">
          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {([
              ['all', `All (${result.claims.length})`, 'var(--bg-elevated)'],
              ['supported', `Supported (${result.summary.claimCounts.supported})`, 'var(--accent)'],
              ['partial', `Partial (${result.summary.claimCounts.partial})`, 'var(--warn)'],
              ['contradicted', `Contradicted (${result.summary.claimCounts.contradicted})`, 'var(--danger)'],
              ['unsupported', `Unsupported (${result.summary.claimCounts.unsupported})`, 'var(--neutral-badge)'],
            ] as const).map(([key, label, tint]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className="nb-btn px-2.5 py-1 font-mono text-[11px] uppercase"
                  style={{
                    backgroundColor: active ? 'var(--ink)' : tint,
                    color: active ? 'var(--bg-elevated)' : key === 'all' || key === 'unsupported' ? 'var(--ink)' : '#111111',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {filteredClaims.length === 0 ? (
            <div className="nb-card p-8 text-center text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
              {result.claims.length === 0
                ? 'Click "Edit AI Text" above to verify an AI answer against your source documents.'
                : 'No claims match this verdict filter.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClaims.map((item) => {
                const selected = activeClaim?.claim.id === item.claim.id;
                const delta = item.refinedByLlm && item.nlpVerdict !== item.verdict;
                return (
                  <button
                    key={item.claim.id}
                    onClick={() => onSelectClaim(item.claim.id)}
                    className="nb-card-interactive w-full p-4 text-left"
                    style={{
                      backgroundColor: selected ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                      boxShadow: selected ? 'var(--shadow-md)' : 'var(--shadow-xs)',
                      transform: selected ? 'translate(-2px, -2px)' : undefined,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="border-2 px-1.5 py-0.5 font-mono text-[10px] font-extrabold"
                          style={{
                            backgroundColor: selected ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                            borderColor: 'var(--border)',
                            color: selected ? '#111111' : 'var(--ink)',
                          }}
                        >
                          #{item.claim.index}
                        </span>
                        <VerdictBadge verdict={item.verdict} compact />
                        {delta && <LlmDeltaBadge from={item.nlpVerdict} to={item.verdict} />}
                      </div>
                      <ConfidenceMeter value={item.confidence} />
                    </div>

                    <p className="text-[13.5px] font-bold leading-snug" style={{ color: 'var(--ink)' }}>
                      {item.claim.text}
                    </p>

                    <p className="mt-2 text-xs font-medium leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {item.explanation}
                    </p>

                    {/* Reason tags */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {item.reasonCodes.map((code) => (
                        <span
                          key={code}
                          className="border-2 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink)',
                          }}
                        >
                          {REASON_LABELS[code]}
                        </span>
                      ))}
                    </div>

                    {selected && item.suggestedFix && (
                      <div
                        className="mt-3 border-2 px-3 py-2 text-[11.5px] font-semibold leading-relaxed"
                        style={{
                          backgroundColor: 'var(--pop-yellow)',
                          borderColor: '#111111',
                          color: '#111111',
                        }}
                      >
                        <strong className="font-mono uppercase">Fix: </strong>
                        {item.suggestedFix}
                      </div>
                    )}

                    {item.evidence[0] && (
                      <div className="mt-2.5 flex items-center justify-between font-mono text-[10.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                        <span className="truncate">
                          {item.evidence[0].docTitle} · {item.evidence[0].sectionTitle}
                        </span>
                        <span className="shrink-0 ml-2">
                          BM25 {Math.round(item.evidence[0].score * 100)}%
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sticky Source Citation Viewer */}
        <div className="nb-card lg:col-span-6 lg:sticky lg:top-[132px] overflow-hidden flex flex-col max-h-[calc(100vh-156px)]">
          {/* Doc tabs */}
          <div
            className="border-b-[2.5px] px-3 py-2.5 flex items-center gap-2 overflow-x-auto"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
          >
            <FileText className="h-4 w-4 shrink-0 ml-1" style={{ color: 'var(--ink)' }} strokeWidth={2.5} />
            {result.parsedDocs.map((pd) => {
              const hasHit = activeClaim?.evidence.some((e) => e.docId === pd.doc.id);
              const isActive = viewingParsedDoc?.doc.id === pd.doc.id;
              return (
                <button
                  key={pd.doc.id}
                  onClick={() => setActiveDocTab(pd.doc.id)}
                  className="inline-flex items-center gap-1.5 border-2 px-2.5 py-1 font-display text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer transition"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: isActive ? 'var(--pop-yellow)' : 'var(--bg-elevated)',
                    color: isActive ? '#111111' : 'var(--ink)',
                  }}
                >
                  <span className="truncate max-w-[160px]">{pd.doc.title}</span>
                  {hasHit && (
                    <span
                      className="h-2 w-2 shrink-0 border border-[#111111]"
                      style={{
                        backgroundColor:
                          activeClaim?.verdict === 'contradicted' ? 'var(--danger)' : 'var(--accent)',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Citation match strip */}
          {matchingEvidenceInDoc && (
            <div
              className="border-b-[2.5px] px-4 py-2 font-mono text-[11px] font-bold flex items-center justify-between gap-2"
              style={{
                backgroundColor:
                  activeClaim?.verdict === 'contradicted'
                    ? 'var(--danger)'
                    : activeClaim?.verdict === 'partial'
                      ? 'var(--pop-yellow)'
                      : 'var(--accent)',
                borderColor: '#111111',
                color: '#111111',
              }}
            >
              <span className="truncate uppercase">
                HIT: {matchingEvidenceInDoc.sectionTitle}
              </span>
              <span className="shrink-0">
                BM25 {Math.round(matchingEvidenceInDoc.score * 100)}%
              </span>
            </div>
          )}

          {/* Full Source Text */}
          <div className="p-5 overflow-y-auto flex-1">{renderHighlightedDoc()}</div>
        </div>
      </div>
    </div>
  );
}
