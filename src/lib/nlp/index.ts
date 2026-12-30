// Unified local-first NLP analysis orchestrator.

import type {
  AnalysisResult,
  ClaimResult,
  ClaimVerdict,
  ConflictFinding,
  ConflictSeverity,
  MatterPack,
} from '../../types';
import { verifyClaims } from './claimVerifier';
import { auditConflicts, buildCoverageMatrix } from './conflictAuditor';
import { parseDocument } from './segmenter';

export function computeScores(claims: ClaimResult[], conflicts: ConflictFinding[]) {
  const claimCounts: Record<ClaimVerdict, number> = {
    supported: 0,
    partial: 0,
    contradicted: 0,
    unsupported: 0,
  };
  for (const c of claims) claimCounts[c.verdict]++;

  const conflictCounts: Record<ConflictSeverity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  for (const cf of conflicts) conflictCounts[cf.severity]++;

  const totalClaims = claims.length;
  const groundingScore =
    totalClaims === 0
      ? 100
      : Math.max(
          0,
          Math.min(
            100,
            Math.round(((claimCounts.supported * 1 + claimCounts.partial * 0.5) / totalClaims) * 100)
          )
        );

  const weightedPenalty =
    conflictCounts.critical * 18 +
    conflictCounts.high * 11 +
    conflictCounts.medium * 6 +
    conflictCounts.low * 3;
  const consistencyScore = Math.max(8, Math.min(100, Math.round(100 * Math.exp(-weightedPenalty / 72))));

  const trustScore =
    totalClaims === 0
      ? consistencyScore
      : Math.round(groundingScore * 0.58 + consistencyScore * 0.42);

  return { claimCounts, conflictCounts, groundingScore, consistencyScore, trustScore };
}

export function runLocalAnalysis(matter: MatterPack): AnalysisResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const parsedDocs = matter.documents.map((doc) => parseDocument(doc));
  const allClauses = parsedDocs.flatMap((p) => p.clauses);
  const entityCount = allClauses.reduce((sum, c) => sum + c.entities.length, 0);

  const claims = verifyClaims(matter.aiResponse, allClauses);
  const conflicts = auditConflicts(parsedDocs);
  const coverageMatrix = buildCoverageMatrix(parsedDocs, conflicts);
  const { claimCounts, conflictCounts, groundingScore, consistencyScore, trustScore } = computeScores(
    claims,
    conflicts
  );

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    summary: {
      matterId: matter.id,
      matterTitle: matter.title,
      analyzedAt: new Date().toISOString(),
      engineMode: 'nlp',
      nlpRuntimeMs: Math.max(1, Math.round((t1 - t0) * 10) / 10),
      docCount: parsedDocs.length,
      clauseCount: allClauses.length,
      entityCount,
      groundingScore,
      consistencyScore,
      trustScore,
      claimCounts,
      conflictCounts,
    },
    parsedDocs,
    claims,
    conflicts,
    coverageMatrix,
    llmChangedCount: 0,
  };
}
