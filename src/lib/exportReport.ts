// Generates downloadable Markdown and JSON audit reports.

import { CONFLICT_TYPE_LABELS, DOMAIN_LABELS, REASON_LABELS, type AnalysisResult } from '../types';

export function buildMarkdownReport(result: AnalysisResult): string {
  const { summary, claims, conflicts } = result;
  const lines: string[] = [];

  lines.push(`# ProofLens Audit Report — ${summary.matterTitle}`);
  lines.push('');
  lines.push(`- **Generated:** ${new Date(summary.analyzedAt).toLocaleString()}`);
  lines.push(`- **Engine Mode:** ${summary.engineMode === 'hybrid' ? `Hybrid (Local NLP + ${summary.llmProvider} / ${summary.llmModel})` : 'Local Client-Side NLP (Zero-Key)'}`);
  lines.push(`- **Runtime:** NLP ${summary.nlpRuntimeMs} ms${summary.llmRuntimeMs ? ` · BYOK ${summary.llmRuntimeMs} ms` : ''}`);
  if (summary.modelsUsed && summary.modelsUsed.length > 0) {
    lines.push(`- **Models Audited:** ${summary.modelsUsed.map((m) => `${m.providerLabel} (${m.model}, ${m.ok ? `${m.latencyMs}ms` : 'ERR'})`).join(' · ')}`);
  }
  lines.push(`- **Corpus:** ${summary.docCount} documents · ${summary.clauseCount} indexed clauses · ${summary.entityCount} extracted entities`);
  lines.push('');
  lines.push('## Executive Scorecard');
  lines.push('');
  lines.push('| Metric | Score | Details |');
  lines.push('| --- | --- | --- |');
  lines.push(`| **Composite Trust Score** | **${summary.trustScore}/100** | Weighted 58% grounding + 42% consistency |`);
  lines.push(`| **Claim Grounding** | **${summary.groundingScore}%** | ${summary.claimCounts.supported} supported · ${summary.claimCounts.partial} partial · ${summary.claimCounts.contradicted} contradicted · ${summary.claimCounts.unsupported} unsupported |`);
  lines.push(`| **Cross-Doc Consistency** | **${summary.consistencyScore}%** | ${summary.conflictCounts.critical} critical · ${summary.conflictCounts.high} high · ${summary.conflictCounts.medium} medium · ${summary.conflictCounts.low} low |`);
  lines.push('');

  if (summary.safeRewrite) {
    lines.push('## Verified Safe Rewrite (BYOK)');
    lines.push('');
    lines.push(`> ${summary.safeRewrite}`);
    lines.push('');
  }

  lines.push(`## ClaimProof — Claim Verification (${claims.length} claims)`);
  lines.push('');
  if (claims.length === 0) {
    lines.push('_No AI response claims submitted for verification._');
  } else {
    claims.forEach((c) => {
      const tag = c.verdict.toUpperCase();
      const reasons = c.reasonCodes.map((r) => REASON_LABELS[r]).join(', ');
      lines.push(`### Claim ${c.claim.index} — \`${tag}\` (${c.confidence}% confidence)`);
      lines.push(`> ${c.claim.text}`);
      lines.push('');
      lines.push(`- **Reasons:** ${reasons || '—'}`);
      if (c.refinedByLlm && c.nlpVerdict !== c.verdict) {
        lines.push(`- **NLP vs. LLM Delta:** Local NLP \`${c.nlpVerdict.toUpperCase()}\` → BYOK \`${c.verdict.toUpperCase()}\``);
      }
      lines.push(`- **Assessment:** ${c.explanation}`);
      if (c.evidence.length > 0) {
        lines.push(`- **Top Citation:** *${c.evidence[0].docTitle}* — ${c.evidence[0].sectionTitle}`);
        lines.push(`  > "${c.evidence[0].text}"`);
      }
      if (c.suggestedFix) {
        lines.push(`- **Suggested Fix:** ${c.suggestedFix}`);
      }
      lines.push('');
    });
  }

  lines.push(`## ConflictLens — Cross-Document Contradictions (${conflicts.length} findings)`);
  lines.push('');
  if (conflicts.length === 0) {
    lines.push('_No cross-document contradictions detected._');
  } else {
    conflicts.forEach((cf, i) => {
      lines.push(`### ${i + 1}. [${cf.severity.toUpperCase()}] ${cf.title}`);
      lines.push(`- **Category:** ${CONFLICT_TYPE_LABELS[cf.type]} · **Domain:** ${DOMAIN_LABELS[cf.domain]} · **Confidence:** ${cf.confidence}%`);
      lines.push(`- **Difference:** \`${cf.differenceHighlight}\``);
      lines.push(`- **Summary:** ${cf.summary}`);
      lines.push(`- **${cf.sideA.docTitle} (${cf.sideA.sectionTitle}):** "${cf.sideA.text}"`);
      lines.push(`- **${cf.sideB.docTitle} (${cf.sideB.sectionTitle}):** "${cf.sideB.text}"`);
      lines.push(`- **Recommendation:** ${cf.recommendation}`);
      lines.push('');
    });
  }

  lines.push('---');
  lines.push('_Generated locally in-browser by ProofLens. No source documents were stored on external servers._');
  return lines.join('\n');
}

export function downloadFile(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
