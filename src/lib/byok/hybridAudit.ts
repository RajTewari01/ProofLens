// Hybrid Pass-2 Semantic Auditor: enriches Pass-1 deterministic NLP findings using the user's BYOK LLM.

import type {
  AnalysisResult,
  ByokConfig,
  ClaimResult,
  ClaimVerdict,
  ConflictFinding,
  ConflictSeverity,
} from '../../types';
import { computeScores } from '../nlp';
import { callByokCompletion, extractJsonObject } from './providers';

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

export async function runHybridAudit(
  localResult: AnalysisResult,
  config: ByokConfig,
  originalAiResponse: string,
  signal?: AbortSignal
): Promise<AnalysisResult> {
  const t0 = performance.now();

  const compactClaims = localResult.claims.map((c) => ({
    id: c.claim.id,
    claim: c.claim.text,
    nlpVerdict: c.nlpVerdict,
    nlpConfidence: c.nlpConfidence,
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
    sideA: { doc: cf.sideA.docTitle, section: cf.sideA.sectionTitle, text: cf.sideA.text.slice(0, 280) },
    sideB: { doc: cf.sideB.docTitle, section: cf.sideB.sectionTitle, text: cf.sideB.text.slice(0, 280) },
  }));

  const systemPrompt = [
    'You are ProofLens Hybrid Semantic Auditor, a meticulous legal, policy, and research fact-checking engine.',
    'You receive Pass-1 deterministic NLP findings with grounded evidence snippets.',
    'Your job:',
    '1. Review every claim against ONLY its provided source excerpts. Return verdict ("supported" | "partial" | "contradicted" | "unsupported"), confidence (0-100), crisp 1-2 sentence rationale citing doc names, and optional suggestedFix.',
    '2. Review every candidate cross-document conflict. Confirm or adjust severity ("critical" | "high" | "medium" | "low"), provide crisp legal/analytical rationale and practical redline recommendation, or set falsePositive: true if clauses address clearly unrelated obligations.',
    '3. Produce a concise "safeRewrite" paragraph correcting every contradicted/unsupported claim in the original AI response so every statement is strictly grounded in the provided excerpts.',
    'Respond strictly with valid JSON matching: {"claims":[{"id":"","verdict":"","confidence":0,"rationale":"","suggestedFix":""}],"conflicts":[{"id":"","severity":"","rationale":"","recommendation":"","falsePositive":false}],"safeRewrite":""}.',
  ].join('\n');

  const userPrompt = JSON.stringify({
    matterTitle: localResult.summary.matterTitle,
    originalAiResponse: originalAiResponse.slice(0, 2200),
    claims: compactClaims,
    conflicts: compactConflicts,
  });

  const rawText = await callByokCompletion(config, systemPrompt, userPrompt, signal);
  const parsed = extractJsonObject<LlmAuditPayload>(rawText);

  let llmChangedCount = 0;

  const claimPatchMap = new Map((parsed.claims ?? []).map((p) => [p.id, p]));
  const updatedClaims: ClaimResult[] = localResult.claims.map((c) => {
    const patch = claimPatchMap.get(c.claim.id);
    if (!patch) return c;
    const verdict = VALID_VERDICTS.includes(patch.verdict) ? patch.verdict : c.verdict;
    const confidence =
      typeof patch.confidence === 'number' && Number.isFinite(patch.confidence)
        ? Math.max(5, Math.min(99, Math.round(patch.confidence)))
        : c.confidence;
    const changed = verdict !== c.nlpVerdict;
    if (changed) llmChangedCount++;

    const nextReasons = [...c.reasonCodes];
    if (changed && !nextReasons.includes('llm_refined')) nextReasons.push('llm_refined');
    else if (!changed && !nextReasons.includes('llm_verified')) nextReasons.push('llm_verified');

    return {
      ...c,
      verdict,
      confidence,
      reasonCodes: nextReasons,
      explanation: patch.rationale || c.explanation,
      suggestedFix: patch.suggestedFix ?? c.suggestedFix,
      refinedByLlm: true,
      llmRationale: patch.rationale,
      llmModel: config.model,
    };
  });

  const conflictPatchMap = new Map((parsed.conflicts ?? []).map((p) => [p.id, p]));
  const updatedConflicts: ConflictFinding[] = [];
  for (const cf of localResult.conflicts) {
    const patch = conflictPatchMap.get(cf.id);
    if (!patch) {
      updatedConflicts.push(cf);
      continue;
    }
    if (patch.falsePositive) {
      llmChangedCount++;
      continue;
    }
    const severity = VALID_SEVERITIES.includes(patch.severity) ? patch.severity : cf.severity;
    if (severity !== cf.nlpSeverity) llmChangedCount++;
    updatedConflicts.push({
      ...cf,
      severity,
      summary: patch.rationale || cf.summary,
      recommendation: patch.recommendation || cf.recommendation,
      refinedByLlm: true,
      llmRationale: patch.rationale,
      llmModel: config.model,
    });
  }

  const { claimCounts, conflictCounts, groundingScore, consistencyScore, trustScore } = computeScores(
    updatedClaims,
    updatedConflicts
  );

  return {
    ...localResult,
    summary: {
      ...localResult.summary,
      engineMode: 'hybrid',
      llmRuntimeMs: Math.round(performance.now() - t0),
      llmProvider: config.provider,
      llmModel: config.model,
      groundingScore,
      consistencyScore,
      trustScore,
      claimCounts,
      conflictCounts,
      safeRewrite: parsed.safeRewrite?.trim() || undefined,
    },
    claims: updatedClaims,
    conflicts: updatedConflicts,
    llmChangedCount,
  };
}
