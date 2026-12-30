import { describe, expect, it } from 'vitest';
import { SAMPLE_MATTERS } from '../../../data/samples';
import { buildMarkdownReport } from '../../exportReport';
import { runLocalAnalysis } from '../index';

describe('ProofLens local NLP engine', () => {
  it('detects planted conflicts and hallucinations in SaaS MSA pack', () => {
    const res = runLocalAnalysis(SAMPLE_MATTERS[0]);

    expect(res.summary.docCount).toBe(3);
    expect(res.summary.clauseCount).toBeGreaterThan(10);
    expect(res.conflicts.length).toBeGreaterThanOrEqual(8);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('99.95%') && cf.differenceHighlight.includes('99.9%'))).toBe(true);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('$250,000') && cf.differenceHighlight.includes('$1,000,000'))).toBe(true);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('72 hours') && cf.differenceHighlight.includes('48 hours'))).toBe(true);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('Delaware') && cf.differenceHighlight.includes('New York'))).toBe(true);

    expect(res.claims.find((c) => c.claim.text.includes('SOC 2'))?.verdict).toBe('unsupported');
    expect(res.claims.find((c) => c.claim.text.includes('Under the MSA'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('24 hours'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('California'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('90 days'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('patent lawsuits'))?.verdict).toBe('unsupported');
  });

  it('detects conflicts and hallucinations in Privacy Policy pack', () => {
    const res = runLocalAnalysis(SAMPLE_MATTERS[1]);

    expect(res.conflicts.length).toBeGreaterThanOrEqual(6);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('AES-256') && cf.differenceHighlight.includes('AES-128'))).toBe(true);
    expect(res.conflicts.some((cf) => cf.type === 'polarity_obligation')).toBe(true);
    expect(res.claims.find((c) => c.claim.text.includes('legacy archives'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('HIPAA'))?.verdict).toBe('unsupported');
    expect(res.claims.find((c) => c.claim.text.includes('14 days'))?.verdict).toBe('contradicted');
  });

  it('detects conflicts and hallucinations in Research Synthesis pack', () => {
    const res = runLocalAnalysis(SAMPLE_MATTERS[2]);

    expect(res.conflicts.length).toBeGreaterThanOrEqual(3);
    expect(res.conflicts.some((cf) => cf.differenceHighlight.includes('n=412') && cf.differenceHighlight.includes('n=1240'))).toBe(true);
    expect(res.claims.find((c) => c.claim.text.includes('35%'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('randomized study proves'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('1.1 seconds'))?.verdict).toBe('contradicted');
    expect(res.claims.find((c) => c.claim.text.includes('malpractice'))?.verdict).toBe('unsupported');
  });

  it('produces offset-valid citations and a complete Markdown audit report', () => {
    const res = runLocalAnalysis(SAMPLE_MATTERS[0]);
    for (const c of res.claims) {
      for (const ev of c.evidence) {
        const doc = SAMPLE_MATTERS[0].documents.find((d) => d.id === ev.docId)!;
        expect(ev.startOffset).toBeGreaterThanOrEqual(0);
        expect(ev.endOffset).toBeGreaterThan(ev.startOffset);
        expect(ev.endOffset).toBeLessThanOrEqual(doc.content.length);
      }
    }
    const md = buildMarkdownReport(res);
    expect(md).toContain('# ProofLens Audit Report');
    expect(md).toContain('## Executive Scorecard');
    expect(md).toContain('## ClaimProof');
    expect(md).toContain('## ConflictLens');
  });
});
