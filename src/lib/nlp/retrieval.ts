// Client-side BM25 + bigram retrieval index over parsed clauses.

import type { ClauseSegment } from '../../types';
import { buildBigrams, stemTokens } from './tokenizer';

export interface IndexedResult {
  clause: ClauseSegment;
  score: number; // normalized 0..1 relative to strong match ceiling
  rawBm25: number;
  matchedTerms: string[];
  bigramOverlap: number;
}

export class ClauseIndex {
  private clauses: ClauseSegment[];
  private df: Map<string, number> = new Map();
  private avgLen: number = 1;
  private clauseTf: Array<Map<string, number>> = [];
  private clauseBigrams: Array<Set<string>> = [];
  private k1 = 1.4;
  private b = 0.72;

  constructor(clauses: ClauseSegment[]) {
    this.clauses = clauses;
    if (clauses.length === 0) return;

    let totalLen = 0;
    for (const c of clauses) {
      totalLen += c.stems.length;
      const tf = new Map<string, number>();
      const seen = new Set<string>();
      for (const s of c.stems) {
        tf.set(s, (tf.get(s) ?? 0) + 1);
        if (!seen.has(s)) {
          seen.add(s);
          this.df.set(s, (this.df.get(s) ?? 0) + 1);
        }
      }
      this.clauseTf.push(tf);
      this.clauseBigrams.push(new Set(buildBigrams(c.stems)));
    }
    this.avgLen = Math.max(1, totalLen / clauses.length);
  }

  private idf(term: string): number {
    const n = this.clauses.length;
    const freq = this.df.get(term) ?? 0;
    return Math.log(1 + (n - freq + 0.5) / (freq + 0.5));
  }

  search(queryText: string, queryStems?: string[], topK = 5, docHint?: string): IndexedResult[] {
    if (this.clauses.length === 0) return [];
    const stems = queryStems ?? stemTokens(queryText.toLowerCase().match(/[a-z0-9%$€£₹]+/g) ?? []);
    const uniqueStems = Array.from(new Set(stems));
    if (uniqueStems.length === 0) return [];

    const qBigrams = new Set(buildBigrams(stems));
    const maxPossibleIdf = uniqueStems.reduce((sum, s) => sum + this.idf(s), 0) || 1;
    const results: IndexedResult[] = [];

    for (let i = 0; i < this.clauses.length; i++) {
      const clause = this.clauses[i];
      const tf = this.clauseTf[i];
      const dl = Math.max(1, clause.stems.length);

      let bm25 = 0;
      const matchedTerms: string[] = [];

      for (const term of uniqueStems) {
        const freq = tf.get(term);
        if (!freq) continue;
        matchedTerms.push(term);
        const idf = this.idf(term);
        const denom = freq + this.k1 * (1 - this.b + (this.b * dl) / this.avgLen);
        bm25 += idf * ((freq * (this.k1 + 1)) / denom);
      }

      if (matchedTerms.length === 0) continue;

      let bigramHits = 0;
      const cBg = this.clauseBigrams[i];
      for (const bg of qBigrams) {
        if (cBg.has(bg)) bigramHits++;
      }
      const bigramOverlap = qBigrams.size > 0 ? bigramHits / qBigrams.size : 0;

      // Combine normalized BM25 recall + term coverage + bigram boost
      const termCoverage = matchedTerms.length / uniqueStems.length;
      const normBm25 = Math.min(1, bm25 / (maxPossibleIdf * 1.45));
      let combined = 0.48 * termCoverage + 0.37 * normBm25 + 0.15 * bigramOverlap;

      // Strong boost if query explicitly names the document title (e.g., "Under the MSA")
      if (docHint) {
        const docLow = clause.docTitle.toLowerCase();
        const hintLow = docHint.toLowerCase();
        if (docLow.includes(hintLow)) {
          combined = Math.min(1, combined + 0.24);
        }
      }

      results.push({
        clause,
        score: Number(Math.min(1, combined).toFixed(3)),
        rawBm25: bm25,
        matchedTerms,
        bigramOverlap,
      });
    }

    return results.sort((a, b) => b.score - a.score || b.rawBm25 - a.rawBm25).slice(0, topK);
  }
}

export function cosineStemSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const fa = new Map<string, number>();
  const fb = new Map<string, number>();
  for (const s of a) fa.set(s, (fa.get(s) ?? 0) + 1);
  for (const s of b) fb.set(s, (fb.get(s) ?? 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [k, va] of fa.entries()) {
    magA += va * va;
    const vb = fb.get(k);
    if (vb) dot += va * vb;
  }
  for (const vb of fb.values()) magB += vb * vb;
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
