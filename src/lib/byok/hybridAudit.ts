// Multi-AI Jury & AI Summary Generator:
// Runs ALL enabled BYOK providers in parallel on Pass-1 grounded evidence snippets,
// aggregates majority consensus votes per claim & conflict, and generates verified safe rewrites.

import type {
  AiProviderSlot,
  AnalysisResult,
  ClaimResult,
  ClaimVerdict,
  ConflictFinding,
  ConflictSeverity,
  MatterPack,
  ModelClaimVote,
  ModelConflictVote,
  ModelRunOutcome,
} from '../../types';
import { computeScores } from '../nlp';
import { callSlotCompletion, extractJsonObject, PROVIDER_PRESETS } from './providers';

interface LlmClaimPatch {
  id: string;
  verdict: ClaimVerdict;
  confidence: number;
  rationale: string;
  suggestedFix?: string;
}

interface LlmConflictPatch {
  id: string;
  severity: ConflictSeverity;
  rationale: string;
  recommendation?: string;
  falsePositive?: boolean;
}

interface LlmAuditPayload {
  claims?: LlmClaimPatch[];
  conflicts?: LlmConflictPatch[];
  safeRewrite?: string;
}

const VALID_VERDICTS: ClaimVerdict[] = ['supported', 'partial', 'contradicted', 'unsupported'];
const VALID_SEVERITIES: ConflictSeverity[] = ['critical', 'high', 'medium', 'low'];

function majorityVerdict(votes: ModelClaimVote[], fallback: ClaimVerdict): { verdict: ClaimVerdict; confidence: number } {
  if (votes.length === 0) return { verdict: fallback, confidence: 70 };
  const counts = new Map<ClaimVerdict, { n: number; confSum: number }>();
  for (const v of votes) {
    const cur = counts.get(v.verdict) ?? { n: 0, confSum: 0 };
    counts.set(v.verdict, { n: cur.n + 1, confSum: cur.confSum + v.confidence });
  }
  const ranked = Array.from(counts.entries()).sort((a, b) => b[1].n - a[1].n || b[1].confSum - a[1].confSum);
  const top = ranked[0];
  return {
    verdict: top[0],
    confidence: Math.min(99, Math.max(10, Math.round(top[1].confSum / top[1].n))),
  };
}

function majoritySeverity(votes: ModelConflictVote[], fallback: ConflictSeverity): ConflictSeverity {
  if (votes.length === 0) return fallback;
  const counts = new Map<ConflictSeverity, number>();
  for (const v of votes) counts.set(v.severity, (counts.get(v.severity) ?? 0) + 1);
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0];
}

export async function runMultiAiAudit(
  localResult: AnalysisResult,
  slots: AiProviderSlot[],
  originalAiResponse: string,
  signal?: AbortSignal
): Promise<AnalysisResult> {
  const t0 = performance.now();

  const compactClaims = localResult.claims.map((c) => ({
    id: c.claim.id,
    claim: c.claim.text,
    nlpVerdict: c.nlpVerdict,
    topEvidence: c.evidence.map((e) => ({
      doc: e.docTitle,
      section: e.sectionTitle,
      excerpt: e.text.slice(0, 320),
    })),
  }));

  const compactConflicts = localResult.conflicts.map((cf) => ({
    id: cf.id,
    type: cf.type,
    domain: cf.domain,
    nlpSeverity: cf.nlpSeverity,
    difference: cf.differenceHighlight,
    sideA: { doc: cf.sideA.docTitle, section: cf.sideA.sectionTitle, text: cf.sideA.text.slice(0, 260) },
    sideB: { doc: cf.sideB.docTitle, section: cf.sideB.sectionTitle, text: cf.sideB.text.slice(0, 260) },
  }));

  const systemPrompt = [
    'You are ProofLens Semantic Auditor, a meticulous legal, policy, and research fact-checking AI.',
    'Review Pass-1 local NLP findings strictly against the provided document excerpts.',
    '1. For each claim: return verdict ("supported" | "partial" | "contradicted" | "unsupported"), confidence (0-100), crisp 1-2 sentence rationale citing doc titles, and optional suggestedFix.',
    '2. For each candidate conflict: confirm or adjust severity ("critical" | "high" | "medium" | "low"), write crisp rationale & practical redline recommendation, or falsePositive: true if unrelated.',
    '3. Write a concise "safeRewrite" paragraph correcting every contradicted/unsupported claim using ONLY facts verified in the source excerpts.',
    'Respond strictly with valid JSON: {"claims":[{"id":"","verdict":"","confidence":0,"rationale":"","suggestedFix":""}],"conflicts":[{"id":"","severity":"","rationale":"","recommendation":"","falsePositive":false}],"safeRewrite":""}.',
  ].join('\n');

  const userPrompt = JSON.stringify({
    matterTitle: localResult.summary.matterTitle,
    originalAiResponse: originalAiResponse.slice(0, 2200),
    claims: compactClaims,
    conflicts: compactConflicts,
  });

  // Execute all enabled AI providers in parallel!
  const settled = await Promise.all(
    slots.map(async (slot) => {
      const start = performance.now();
      const label = PROVIDER_PRESETS[slot.provider].shortLabel;
      try {
        const raw = await callSlotCompletion(slot, systemPrompt, userPrompt, true, signal);
        const parsed = extractJsonObject<LlmAuditPayload>(raw);
        return {
          slot,
          label,
          latencyMs: Math.round(performance.now() - start),
          ok: true as const,
          parsed,
        };
      } catch (err) {
        return {
          slot,
          label,
          latencyMs: Math.round(performance.now() - start),
          ok: false as const,
          error: err instanceof Error ? err.message : 'Request failed',
        };
      }
    })
  );

  const outcomes: ModelRunOutcome[] = settled.map((r) => ({
    provider: r.slot.provider,
    providerLabel: r.label,
    model: r.slot.model,
    ok: r.ok,
    latencyMs: r.latencyMs,
    error: r.ok ? undefined : r.error,
    safeRewrite: r.ok ? r.parsed.safeRewrite?.trim() : undefined,
  }));

  const successful = settled.filter((r): r is Extract<typeof r, { ok: true }> => r.ok);
  if (successful.length === 0) {
    const errors = outcomes.map((o) => `${o.providerLabel}: ${o.error}`).join(' | ');
    throw new Error(errors || 'All AI provider calls failed.');
  }

  let llmChangedCount = 0;

  const updatedClaims: ClaimResult[] = localResult.claims.map((c) => {
    const votes: ModelClaimVote[] = [];
    for (const run of successful) {
      const patch = (run.parsed.claims ?? []).find((p) => p.id === c.claim.id);
      if (!patch) continue;
      const verdict = VALID_VERDICTS.includes(patch.verdict) ? patch.verdict : c.nlpVerdict;
      const confidence =
        typeof patch.confidence === 'number' && Number.isFinite(patch.confidence)
          ? Math.max(5, Math.min(99, Math.round(patch.confidence)))
          : c.nlpConfidence;
      votes.push({
        provider: run.slot.provider,
        providerLabel: run.label,
        model: run.slot.model,
        verdict,
        confidence,
        rationale: patch.rationale || c.explanation,
        suggestedFix: patch.suggestedFix,
      });
    }

    if (votes.length === 0) return c;
    const agg = majorityVerdict(votes, c.nlpVerdict);
    const changed = agg.verdict !== c.nlpVerdict;
    if (changed) llmChangedCount++;

    const lead = votes.find((v) => v.verdict === agg.verdict) ?? votes[0];
    const nextReasons = [...c.reasonCodes];
    if (changed && !nextReasons.includes('llm_refined')) nextReasons.push('llm_refined');
    else if (!changed && !nextReasons.includes('llm_verified')) nextReasons.push('llm_verified');

    return {
      ...c,
      verdict: agg.verdict,
      confidence: agg.confidence,
      reasonCodes: nextReasons,
      explanation: lead.rationale,
      suggestedFix: lead.suggestedFix ?? c.suggestedFix,
      refinedByLlm: true,
      llmRationale: lead.rationale,
      llmModel: successful.length > 1 ? `${successful.length}-AI Consensus` : lead.model,
      modelVotes: votes,
    };
  });

  const updatedConflicts: ConflictFinding[] = [];
  for (const cf of localResult.conflicts) {
    const votes: ModelConflictVote[] = [];
    let recommendation = cf.recommendation;

    for (const run of successful) {
      const patch = (run.parsed.conflicts ?? []).find((p) => p.id === cf.id);
      if (!patch) continue;
      const severity = VALID_SEVERITIES.includes(patch.severity) ? patch.severity : cf.nlpSeverity;
      if (patch.recommendation) recommendation = patch.recommendation;
      votes.push({
        provider: run.slot.provider,
        providerLabel: run.label,
        model: run.slot.model,
        severity,
        rationale: patch.rationale || cf.summary,
        falsePositive: patch.falsePositive,
      });
    }

    const fpCount = votes.filter((v) => v.falsePositive).length;
    if (votes.length > 0 && fpCount > votes.length / 2) {
      llmChangedCount++;
      continue;
    }

    const activeVotes = votes.filter((v) => !v.falsePositive);
    const aggSev = majoritySeverity(activeVotes, cf.nlpSeverity);
    if (aggSev !== cf.nlpSeverity) llmChangedCount++;
    const lead = activeVotes.find((v) => v.severity === aggSev) ?? activeVotes[0];

    updatedConflicts.push({
      ...cf,
      severity: aggSev,
      summary: lead?.rationale || cf.summary,
      recommendation,
      refinedByLlm: votes.length > 0,
      llmRationale: lead?.rationale,
      llmModel: successful.length > 1 ? `${successful.length}-AI Consensus` : lead?.model,
      modelVotes: votes,
    });
  }

  const { claimCounts, conflictCounts, groundingScore, consistencyScore, trustScore } = computeScores(
    updatedClaims,
    updatedConflicts
  );

  const firstRewrite = successful.find((r) => r.parsed.safeRewrite?.trim())?.parsed.safeRewrite?.trim();
  const failedWarnings = outcomes.filter((o) => !o.ok).map((o) => `${o.providerLabel}: ${o.error}`);

  return {
    ...localResult,
    summary: {
      ...localResult.summary,
      engineMode: 'hybrid',
      llmRuntimeMs: Math.round(performance.now() - t0),
      llmProvider: successful[0].slot.provider,
      llmModel:
        successful.length === 1
          ? `${successful[0].label} · ${successful[0].slot.model}`
          : `${successful.length} AIs (${successful.map((s) => s.label).join(' + ')})`,
      modelsUsed: outcomes,
      groundingScore,
      consistencyScore,
      trustScore,
      claimCounts,
      conflictCounts,
      safeRewrite: firstRewrite,
    },
    claims: updatedClaims,
    conflicts: updatedConflicts,
    llmChangedCount,
    llmError: failedWarnings.length > 0 ? failedWarnings.join(' · ') : undefined,
  };
}

// Generate an executive summary directly from the loaded source documents using any connected AI,
// so users can test live AI hallucination auditing end-to-end without leaving ProofLens.
export async function generateAiSummaryFromMatter(
  slot: AiProviderSlot,
  matter: MatterPack
): Promise<string> {
  if (matter.documents.length === 0) {
    throw new Error('Load at least one source document before generating an AI summary.');
  }
  const combinedDocs = matter.documents
    .map((d) => `=== ${d.title} ===\n${d.content.slice(0, 3500)}`)
    .join('\n\n');

  const systemPrompt =
    'Summarize the key terms, dates, monetary figures, obligations, and findings across these documents in 6 to 8 concise declarative sentences (one sentence per line, plain text, no markdown bullets). Be concrete with exact numbers and terms.';

  return callSlotCompletion(slot, systemPrompt, combinedDocs, false);
}
