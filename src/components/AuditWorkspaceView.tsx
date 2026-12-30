import {
  Bot,
  Cpu,
  FilePlus2,
  GitCompareArrows,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  AiProviderSlot,
  AnalysisResult,
  AuditSubTab,
  MatterPack,
} from '../types';
import { PROVIDER_PRESETS } from '../lib/byok/providers';
import { ScoreTile, VerdictBadge } from './ui/Badges';
import { ClaimProofView } from './ClaimProofView';
import { ConflictLensView } from './ConflictLensView';

interface AuditWorkspaceViewProps {
  matter: MatterPack;
  result: AnalysisResult;
  subTab: AuditSubTab;
  onChangeSubTab: (tab: AuditSubTab) => void;
  selectedClaimId: string | null;
  onSelectClaim: (id: string) => void;
  selectedConflictId: string | null;
  onSelectConflict: (id: string) => void;
  onUpdateAiResponse: (text: string) => void;
  readySlots: AiProviderSlot[];
  runningAi: boolean;
  generatingDraft: boolean;
  onRunAllAis: () => void;
  onGenerateAiDraft: (slot: AiProviderSlot) => void;
  onOpenAiHub: () => void;
  onOpenSources: () => void;
}

export function AuditWorkspaceView({
  matter,
  result,
  subTab,
  onChangeSubTab,
  selectedClaimId,
  onSelectClaim,
  selectedConflictId,
  onSelectConflict,
  onUpdateAiResponse,
  readySlots,
  runningAi,
  generatingDraft,
  onRunAllAis,
  onGenerateAiDraft,
  onOpenAiHub,
  onOpenSources,
}: AuditWorkspaceViewProps) {
  const { summary, claims, conflicts } = result;

  const subTabs: Array<{ id: AuditSubTab; label: string; count?: number | string; Icon: typeof ShieldCheck }> = [
    { id: 'claims', label: 'Verify Claims (ClaimProof)', count: claims.length, Icon: ShieldCheck },
    { id: 'conflicts', label: 'Doc Conflicts (ConflictLens)', count: conflicts.length, Icon: GitCompareArrows },
    {
      id: 'jury',
      label: 'AI Jury & Safe Rewrite',
      count: summary.modelsUsed ? `${summary.modelsUsed.filter((m) => m.ok).length} AIs` : 'Optional',
      Icon: Bot,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Matter & AI Engine Bar */}
      <section className="nb-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase"
                style={{
                  backgroundColor: summary.engineMode === 'hybrid' ? 'var(--info)' : 'var(--accent)',
                  borderColor: '#141413',
                  color: '#141413',
                }}
              >
                <Cpu className="h-3 w-3" />
                {summary.engineMode === 'hybrid'
                  ? `Hybrid · ${summary.llmModel}`
                  : `Local NLP · ${summary.nlpRuntimeMs}ms`}
              </span>
              <span className="font-mono text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                {summary.docCount} docs · {summary.clauseCount} clauses · {summary.entityCount} entities
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight truncate" style={{ color: 'var(--ink)' }}>
              {matter.title}
            </h1>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
              {matter.description}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {readySlots.length > 0 ? (
              <>
                <button
                  onClick={() => onGenerateAiDraft(readySlots[0])}
                  disabled={generatingDraft || matter.documents.length === 0}
                  className="nb-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                  title={`Ask ${PROVIDER_PRESETS[readySlots[0].provider].shortLabel} to summarize your docs and audit its own output`}
                >
                  {generatingDraft ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  {generatingDraft ? 'Drafting…' : `AI Summarize (${PROVIDER_PRESETS[readySlots[0].provider].shortLabel})`}
                </button>
                <button
                  onClick={onRunAllAis}
                  disabled={runningAi}
                  className="nb-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                  style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
                >
                  {runningAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  {runningAi
                    ? 'Auditing…'
                    : readySlots.length > 1
                      ? `Run All ${readySlots.length} AIs`
                      : `Run ${PROVIDER_PRESETS[readySlots[0].provider].shortLabel} Audit`}
                </button>
              </>
            ) : (
              <button
                onClick={onOpenAiHub}
                className="nb-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Connect All AIs (BYOK)
              </button>
            )}
            <button
              onClick={onOpenSources}
              className="nb-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs"
              style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--ink)' }}
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Manage Docs
            </button>
          </div>
        </div>

        {/* 3 Clean KPI Score Tiles */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <ScoreTile
            score={summary.trustScore}
            label="Composite Trust"
            detail="Weighted 58% claim grounding + 42% cross-doc consistency"
          />
          <ScoreTile
            score={summary.groundingScore}
            label="Claim Grounding"
            detail={`${summary.claimCounts.supported} supported · ${summary.claimCounts.contradicted} contradicted · ${summary.claimCounts.unsupported} unsupported`}
          />
          <ScoreTile
            score={summary.consistencyScore}
            label="Doc Consistency"
            detail={`${summary.conflictCounts.critical} critical · ${summary.conflictCounts.high} high · ${summary.conflictCounts.medium} medium conflicts`}
          />
        </div>
      </section>

      {/* Inner Segmented Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {subTabs.map(({ id, label, count, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              onClick={() => onChangeSubTab(id)}
              className="nb-btn inline-flex items-center gap-2 px-4 py-2 text-xs"
              style={{
                backgroundColor: active ? 'var(--ink)' : 'var(--bg-elevated)',
                color: active ? 'var(--bg-elevated)' : 'var(--ink)',
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {count !== undefined && (
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: active ? 'var(--pop-yellow)' : 'var(--bg-subtle)',
                    color: active ? '#141413' : 'var(--ink)',
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-view content */}
      {subTab === 'claims' && (
        <ClaimProofView
          matter={matter}
          result={result}
          selectedClaimId={selectedClaimId}
          onSelectClaim={onSelectClaim}
          onUpdateAiResponse={onUpdateAiResponse}
          onOpenAiHub={onOpenAiHub}
        />
      )}

      {subTab === 'conflicts' && (
        <ConflictLensView
          result={result}
          selectedConflictId={selectedConflictId}
          onSelectConflict={onSelectConflict}
        />
      )}

      {subTab === 'jury' && (
        <section className="space-y-5">
          {!summary.modelsUsed || summary.modelsUsed.length === 0 ? (
            <div className="nb-card p-8 text-center space-y-3">
              <Bot className="h-8 w-8 mx-auto" style={{ color: 'var(--ink)' }} />
              <h2 className="font-display text-xl font-bold" style={{ color: 'var(--ink)' }}>
                Multi-AI Consensus Jury
              </h2>
              <p className="text-sm max-w-xl mx-auto" style={{ color: 'var(--ink-secondary)' }}>
                Right now you are looking at <strong>Pass 1 (100% Local Client-Side NLP)</strong>. Connect 1 or multiple AI providers in the <strong>All AI Hub</strong> to cross-verify claims in parallel, compare Local NLP vs. Gemini / GPT / Claude / Grok side by side, and generate a grounded safe rewrite.
              </p>
              <button
                onClick={onOpenAiHub}
                className="nb-btn inline-flex items-center gap-2 px-4 py-2.5 text-xs"
                style={{ backgroundColor: 'var(--pop-yellow)', color: '#141413', borderColor: '#141413' }}
              >
                <Sparkles className="h-4 w-4" />
                Open All AI Hub
              </button>
            </div>
          ) : (
            <>
              {/* Model Run Outcomes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {summary.modelsUsed.map((m) => (
                  <div key={`${m.provider}-${m.model}`} className="nb-card-flat p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold" style={{ color: 'var(--ink)' }}>
                        {m.providerLabel}
                      </span>
                      <span
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold"
                        style={{
                          backgroundColor: m.ok ? 'var(--accent-soft)' : 'var(--danger-soft)',
                          borderColor: 'var(--border)',
                          color: 'var(--ink)',
                        }}
                      >
                        {m.ok ? `${m.latencyMs} ms` : 'ERR'}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] truncate mt-1" style={{ color: 'var(--ink-muted)' }}>
                      {m.model}
                    </div>
                    {m.error && (
                      <div className="text-[11px] mt-1.5 font-medium" style={{ color: 'var(--danger)' }}>
                        {m.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Safe Rewrite */}
              {summary.safeRewrite && (
                <div className="nb-card p-5" style={{ backgroundColor: 'var(--info-soft)' }}>
                  <div className="font-mono text-[11px] font-bold uppercase mb-1.5" style={{ color: 'var(--ink)' }}>
                    Verified Safe Rewrite
                  </div>
                  <p className="text-sm font-medium leading-relaxed" style={{ color: 'var(--ink)' }}>
                    {summary.safeRewrite}
                  </p>
                </div>
              )}

              {/* Per-Claim Consensus Matrix */}
              <div className="nb-card overflow-hidden">
                <div className="border-b-2 px-5 py-3 flex items-center justify-between" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}>
                  <h2 className="font-display text-sm font-bold" style={{ color: 'var(--ink)' }}>
                    Local NLP vs. Multi-AI Verdict Matrix
                  </h2>
                  <span className="font-mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {result.llmChangedCount} verdict delta{result.llmChangedCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b-2 text-left" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
                        <th className="px-4 py-2.5 font-mono text-[10.5px] uppercase">Claim</th>
                        <th className="px-3 py-2.5 font-mono text-[10.5px] uppercase">Local NLP</th>
                        <th className="px-3 py-2.5 font-mono text-[10.5px] uppercase">Consensus</th>
                        <th className="px-4 py-2.5 font-mono text-[10.5px] uppercase">Individual AI Votes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claims.map((c) => (
                        <tr key={c.claim.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-soft)' }}>
                          <td className="px-4 py-3 max-w-md font-medium" style={{ color: 'var(--ink)' }}>
                            <span className="font-mono text-[10px] mr-1.5" style={{ color: 'var(--ink-muted)' }}>
                              #{c.claim.index}
                            </span>
                            {c.claim.text}
                          </td>
                          <td className="px-3 py-3"><VerdictBadge verdict={c.nlpVerdict} compact /></td>
                          <td className="px-3 py-3"><VerdictBadge verdict={c.verdict} compact /></td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {(c.modelVotes ?? []).map((v) => (
                                <span
                                  key={`${c.claim.id}-${v.provider}`}
                                  className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px]"
                                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-subtle)' }}
                                  title={v.rationale}
                                >
                                  <strong>{v.providerLabel}:</strong> {v.verdict}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
