// ClaimProof — Deterministic client-side claim decomposition & citation verification engine.

import type {
  AtomicClaim,
  ClaimResult,
  ClaimVerdict,
  ClauseSegment,
  EvidenceSpan,
  ExtractedEntity,
  ReasonCode,
} from '../../types';
import { detectPolarity, extractEntities, formatDurationCompact } from './entities';
import { ClauseIndex } from './retrieval';
import { classifyDomains, stemTokens, tokenize } from './tokenizer';

const META_CHATTER_RE = /^(?:here is|here's|below is|sure[,!]|certainly[,!]|based on the provided|in summary[:.,]?$|executive summary[:.]?$|key takeaways[:.]?$)/i;

export function decomposeClaims(aiResponse: string): AtomicClaim[] {
  const cleaned = aiResponse.trim();
  if (!cleaned) return [];

  // Split by newlines / bullets first, then split longer paragraphs into sentences
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rawClaims: string[] = [];

  for (const line of lines) {
    // Skip markdown headings
    if (/^#{1,4}\s+/.test(line)) continue;
    const stripped = line.replace(/^(?:[-*•]|\d+[.)])\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1').trim();
    if (stripped.length < 16) continue;
    if (META_CHATTER_RE.test(stripped) && stripped.length < 85) continue;

    // Split multi-sentence lines cleanly while preserving abbreviations
    const sentences = stripped
      .split(/(?<![A-Z]\.)(?<!\b(?:Inc|Ltd|LLC|Corp|vs|e\.g|i\.e|Sec|Art|No|Dr|p|pp))\.(?=\s+[A-Z0-9"“])/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 16);

    for (let s of sentences) {
      if (!/[.!?]$/.test(s)) s += '.';
      rawClaims.push(s);
    }
  }

  return rawClaims.map((text, idx) => {
    // Extract optional bracketed citation hint e.g. [MSA] or inline "under the MSA"
    const hintMatch = text.match(/\[([A-Za-z0-9 _#.-]{2,35})\]/);
    const inlineDocMatch = text.match(/\b(?:under|in|per|according to)\s+the\s+(MSA|Master Services Agreement|Order Form|DPA|Data Processing Addendum|Privacy Policy|Engineering Spec|Subprocessor)\b/i);
    const cleanForNlp = text.replace(/\[[^\]]+\]/g, '').trim();
    return {
      id: `claim-${idx + 1}`,
      index: idx + 1,
      text: cleanForNlp,
      domains: classifyDomains(cleanForNlp),
      entities: extractEntities(cleanForNlp),
      polarity: detectPolarity(cleanForNlp),
      citedDocHint: hintMatch ? hintMatch[1].trim() : inlineDocMatch ? inlineDocMatch[1].trim() : undefined,
    };
  });
}

function significantValueEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
  return entities.filter((e) =>
    e.type === 'money' ||
    e.type === 'duration' ||
    e.type === 'percentage' ||
    e.type === 'date' ||
    e.type === 'sample_size' ||
    e.type === 'jurisdiction' ||
    e.type === 'standard'
  );
}

function valuesMatch(a: ExtractedEntity, b: ExtractedEntity): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'money') {
    return a.unit === b.unit && a.numericValue !== undefined && b.numericValue !== undefined && Math.abs(a.numericValue - b.numericValue) <= 0.01;
  }
  if (a.type === 'duration') {
    if (a.numericValue === undefined || b.numericValue === undefined) return false;
    const tol = Math.max(0.00001, Math.min(a.numericValue, b.numericValue) * 0.02);
    return Math.abs(a.numericValue - b.numericValue) <= tol;
  }
  if (a.type === 'percentage') {
    return a.numericValue !== undefined && b.numericValue !== undefined && Math.abs(a.numericValue - b.numericValue) <= 0.05;
  }
  if (a.type === 'sample_size') {
    return a.numericValue !== undefined && b.numericValue !== undefined && a.numericValue === b.numericValue;
  }
  return a.normalized.toLowerCase() === b.normalized.toLowerCase();
}

function normalizeForQuote(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function hasExplicitAntonym(claimText: string, evidenceText: string): boolean {
  const cLow = claimText.toLowerCase();
  const eLow = evidenceText.toLowerCase();

  const antonymPairs: Array<[RegExp, RegExp]> = [
    [/\b(?:never|does not|do not|shall not|must not|prohibited|cannot|no)\b.{0,30}\b(?:share|sell|disclose|transfer|train)\b/, /\b(?:may|can|permitted|authorized|reserves the right|will)\b.{0,30}\b(?:share|sell|disclose|transfer|train)\b/],
    [/\b(?:unlimited|uncapped|no cap)\b/, /\b(?:capped|limit(?:ed)?|shall not exceed|aggregate liability|maximum)\b/],
    [/\b(?:does not|will not|no|not)\b.{0,20}\b(?:auto-?renew|automatically renew)\b/, /\b(?:automatically renew|auto-?renew)\b/],
    [/\b(?:decreas|reduc|lower|declin)\w*\b/, /\b(?:increas|rais|higher|worsen|grew)\w*\b/],
    [/\b(?:causal|proves?|proved|caused|causes|directly\s+reduces?)\b/, /\b(?:correlat|associat|observational|no\s+causal|does\s+not\s+establish\s+caus|no\s+reduction)\w*\b/],
    [/\b(?:randomized(?:\s+controlled)?(?:\s+trial)?)\b/, /\b(?:observational|rather\s+than\s+a\s+randomized)\b/],
    [/\b(?:aes[-\s]?256)\b/, /\b(?:aes[-\s]?128|unencrypted|plaintext)\b/],
    [/\b(?:exclusive(?:ly)?|only)\b.{0,25}\b(?:owns?|retained|stored|processed)\b/, /\b(?:non-?exclusive|shared|third[- ]?part|sub-?processor)\b/],
    [/\b(?:all|every|100%)\b.{0,25}\b(?:encrypted|deleted|covered|indemnif)\b/, /\b(?:except|exclud|backup|aggregate|not covered|does not cover|aes[-\s]?128|legacy)\b/],
  ];

  for (const [a, b] of antonymPairs) {
    if ((a.test(cLow) && b.test(eLow)) || (b.test(cLow) && a.test(eLow))) {
      return true;
    }
  }
  return false;
}

function hasOppositePolarity(claimText: string, evidenceText: string, claimPol: string, evPol: string): boolean {
  if (hasExplicitAntonym(claimText, evidenceText)) return true;

  if (
    (claimPol === 'prohibited' && (evPol === 'mandatory' || evPol === 'permissive')) ||
    ((claimPol === 'mandatory' || claimPol === 'permissive') && evPol === 'prohibited')
  ) {
    return true;
  }

  return false;
}

interface EntityComparison {
  matched: string[];
  mismatches: Array<{ code: ReasonCode; message: string; claimVal: string; evVal: string }>;
  missing: ExtractedEntity[];
}

function compareEntities(claimEntities: ExtractedEntity[], evidenceEntities: ExtractedEntity[]): EntityComparison {
  const cVals = significantValueEntities(claimEntities);
  const eVals = significantValueEntities(evidenceEntities);

  const matched: string[] = [];
  const mismatches: Array<{ code: ReasonCode; message: string; claimVal: string; evVal: string }> = [];
  const missing: ExtractedEntity[] = [];

  for (const ce of cVals) {
    const exactMatch = eVals.find((ee) => valuesMatch(ce, ee));
    if (exactMatch) {
      matched.push(ce.raw);
      continue;
    }

    const sameType = eVals.filter((ee) => ee.type === ce.type);
    if (sameType.length > 0) {
      const nearest = sameType[0];
      if (ce.type === 'money') {
        mismatches.push({
          code: 'money_mismatch',
          message: `Claim states ${ce.raw} (${ce.normalized}), whereas source specifies ${nearest.raw} (${nearest.normalized}).`,
          claimVal: ce.raw,
          evVal: nearest.raw,
        });
      } else if (ce.type === 'duration') {
        mismatches.push({
          code: 'duration_mismatch',
          message: `Claim states ${ce.raw} (${formatDurationCompact(ce.numericValue ?? 0)}), whereas source specifies ${nearest.raw} (${formatDurationCompact(nearest.numericValue ?? 0)}).`,
          claimVal: ce.raw,
          evVal: nearest.raw,
        });
      } else if (ce.type === 'percentage') {
        mismatches.push({
          code: 'percentage_mismatch',
          message: `Claim cites ${ce.raw}, whereas source reports ${nearest.raw}.`,
          claimVal: ce.raw,
          evVal: nearest.raw,
        });
      } else if (ce.type === 'date') {
        mismatches.push({
          code: 'date_mismatch',
          message: `Claim cites date ${ce.raw} (${ce.normalized}), whereas source cites ${nearest.raw} (${nearest.normalized}).`,
          claimVal: ce.raw,
          evVal: nearest.raw,
        });
      } else if (ce.type === 'sample_size') {
        mismatches.push({
          code: 'sample_size_mismatch',
          message: `Claim reports ${ce.raw}, whereas source reports ${nearest.raw}.`,
          claimVal: ce.raw,
          evVal: nearest.raw,
        });
      } else if (ce.type === 'jurisdiction') {
        mismatches.push({
          code: 'jurisdiction_mismatch',
          message: `Claim names jurisdiction "${ce.normalized}", whereas source specifies "${nearest.normalized}".`,
          claimVal: ce.normalized,
          evVal: nearest.normalized,
        });
      } else if (ce.type === 'standard') {
        missing.push(ce);
      }
    } else {
      missing.push(ce);
    }
  }

  return { matched, mismatches, missing };
}

function toEvidenceSpan(clause: ClauseSegment, score: number, matchedTerms: string[]): EvidenceSpan {
  return {
    clauseId: clause.id,
    docId: clause.docId,
    docTitle: clause.docTitle,
    sectionTitle: clause.sectionTitle,
    text: clause.text,
    startOffset: clause.startOffset,
    endOffset: clause.endOffset,
    score,
    matchedTerms,
  };
}

export function verifyClaims(aiResponse: string, allClauses: ClauseSegment[]): ClaimResult[] {
  const claims = decomposeClaims(aiResponse);
  if (claims.length === 0) return [];

  const index = new ClauseIndex(allClauses);

  return claims.map((claim) => {
    const tokens = tokenize(claim.text);
    const stems = stemTokens(tokens);
    const retrieved = index.search(claim.text, stems, 6, claim.citedDocHint);

    if (retrieved.length === 0 || retrieved[0].score < 0.22) {
      return {
        claim,
        verdict: 'unsupported',
        nlpVerdict: 'unsupported',
        confidence: Math.round((1 - (retrieved[0]?.score ?? 0)) * 88),
        nlpConfidence: Math.round((1 - (retrieved[0]?.score ?? 0)) * 88),
        reasonCodes: ['no_relevant_evidence'],
        explanation: 'No sufficiently relevant clause or passage was found in the loaded source documents to substantiate this claim.',
        evidence: retrieved.slice(0, 2).map((r) => toEvidenceSpan(r.clause, r.score, r.matchedTerms)),
        conflictDetails: [],
        suggestedFix: 'Remove this claim or attach a primary source document that explicitly supports it.',
      };
    }

    let best = retrieved[0];
    // Respect explicit document citation hints (e.g. "Under the MSA...") so a hallucinated
    // number that happens to appear in another doc doesn't hijack citation matching.
    if (claim.citedDocHint) {
      const hintLow = claim.citedDocHint.toLowerCase();
      const citedMatch = retrieved.find((r) => r.clause.docTitle.toLowerCase().includes(hintLow) && r.score >= 0.34);
      if (citedMatch) {
        best = citedMatch;
      }
    }
    const normClaim = normalizeForQuote(claim.text);
    const normBest = normalizeForQuote(best.clause.text);
    const isDirectQuote = normClaim.length >= 25 && (normBest.includes(normClaim) || normClaim.includes(normBest));

    // Check across top evidence candidates (important when one doc supports and another contradicts!)
    let chosenCandidate = best;
    let entityEval = compareEntities(claim.entities, best.clause.entities);
    let polarityConflict = hasOppositePolarity(claim.text, best.clause.text, claim.polarity, best.clause.polarity);
    const allEvidenceEntities = retrieved
      .filter((r) => r.score >= Math.max(0.28, best.score * 0.65))
      .flatMap((r) => r.clause.entities);

    // If best clause misses an entity or mismatches, check if another strong clause matches it cleanly
    // (but respect explicit document citation hints like "Under the MSA")
    if ((entityEval.mismatches.length > 0 || entityEval.missing.length > 0) && !claim.citedDocHint) {
      const betterSupport = retrieved.slice(1).find((r) => {
        if (r.score < Math.max(0.32, best.score * 0.72)) return false;
        const altEval = compareEntities(claim.entities, r.clause.entities);
        return altEval.mismatches.length === 0 && altEval.matched.length > entityEval.matched.length;
      });
      if (betterSupport) {
        chosenCandidate = betterSupport;
        entityEval = compareEntities(claim.entities, betterSupport.clause.entities);
        polarityConflict = hasOppositePolarity(claim.text, betterSupport.clause.text, claim.polarity, betterSupport.clause.polarity);
      }
    }

    // Also catch universal claims ("all/every ... AES-256") contradicted by an explicit exception clause anywhere in corpus
    const claimHasAllEncrypted = /\b(all|every)\b.{0,95}\baes[-\s]?256\b/i.test(claim.text);
    const conflictingStandardClause = claimHasAllEncrypted
      ? allClauses.find((c) => /\baes[-\s]?128\b|\bunencrypted\b/i.test(c.text))
      : undefined;
    if (conflictingStandardClause) {
      chosenCandidate = {
        clause: conflictingStandardClause,
        score: Math.max(best.score, 0.72),
        rawBm25: best.rawBm25,
        matchedTerms: ['encrypt', 'aes'],
        bigramOverlap: 0.25,
      };
      polarityConflict = true;
    }

    const explicitAntonym = hasExplicitAntonym(claim.text, chosenCandidate.clause.text);

    // Also catch missing standards/entities mentioned nowhere across ANY strong evidence span
    const globalMissingStandards = entityEval.missing.filter((ce) => {
      if (ce.type !== 'standard' && ce.type !== 'money' && ce.type !== 'percentage' && ce.type !== 'sample_size' && ce.type !== 'duration') {
        return false;
      }
      return !allEvidenceEntities.some((ee) => valuesMatch(ce, ee));
    });

    const reasonCodes: ReasonCode[] = [];
    const conflictDetails: string[] = [];
    let verdict: ClaimVerdict;
    let confidence: number;
    let explanation: string;
    let suggestedFix: string | undefined;

    if (entityEval.mismatches.length > 0) {
      verdict = 'contradicted';
      for (const mm of entityEval.mismatches) {
        if (!reasonCodes.includes(mm.code)) reasonCodes.push(mm.code);
        conflictDetails.push(mm.message);
      }
      if (polarityConflict) {
        reasonCodes.push('polarity_conflict');
        conflictDetails.push('Claim framing or obligation polarity conflicts with the matched source clause.');
      }
      confidence = Math.min(97, Math.round(68 + chosenCandidate.score * 26 + entityEval.mismatches.length * 4));
      explanation = `Contradicted by ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}): ${entityEval.mismatches[0].message}`;
      suggestedFix = `Update the claim to reflect the source value (${entityEval.mismatches.map((m) => `${m.claimVal} -> ${m.evVal}`).join('; ')}).`;
    } else if ((explicitAntonym && chosenCandidate.score >= 0.25) || (polarityConflict && chosenCandidate.score >= 0.34)) {
      verdict = 'contradicted';
      reasonCodes.push('polarity_conflict');
      conflictDetails.push(
        `Claim expresses "${claim.polarity}" framing, while ${chosenCandidate.clause.docTitle} states conflicting obligation/polarity ("${chosenCandidate.clause.polarity}").`
      );
      confidence = Math.min(93, Math.round(60 + chosenCandidate.score * 32));
      explanation = `Obligation or directional conflict detected against ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}). The source reverses or restricts what the claim states.`;
      suggestedFix = `Reword to match the exact obligation and qualifiers in ${chosenCandidate.clause.docTitle}.`;
    } else if (isDirectQuote) {
      verdict = 'supported';
      reasonCodes.push('exact_quote_match');
      if (entityEval.matched.length > 0) reasonCodes.push('entity_match');
      confidence = 97;
      explanation = `Directly supported verbatim by ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}).`;
    } else if (globalMissingStandards.length > 0) {
      verdict = chosenCandidate.score >= 0.4 ? 'partial' : 'unsupported';
      reasonCodes.push('partial_lexical_support', 'missing_caveat');
      if (entityEval.matched.length > 0) reasonCodes.push('entity_match');
      const missingList = globalMissingStandards.map((e) => e.raw).join(', ');
      conflictDetails.push(`Unverified detail(s) not found in retrieved sources: ${missingList}.`);
      confidence = Math.min(89, Math.round(52 + chosenCandidate.score * 32));
      explanation = `Topic matches ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}), but specific detail(s) (${missingList}) could not be verified in the source corpus.`;
      suggestedFix = `Remove or substantiate unverified claim element(s): ${missingList}.`;
    } else if (chosenCandidate.score >= 0.5 || (chosenCandidate.score >= 0.38 && entityEval.matched.length > 0)) {
      verdict = 'supported';
      reasonCodes.push('high_lexical_support');
      if (entityEval.matched.length > 0) reasonCodes.push('entity_match');
      confidence = Math.min(95, Math.round(54 + chosenCandidate.score * 40 + (entityEval.matched.length > 0 ? 5 : 0)));
      explanation = `Substantiated by ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle})${
        entityEval.matched.length > 0 ? ` — verified value(s): ${entityEval.matched.join(', ')}` : ''
      }.`;
    } else {
      verdict = 'partial';
      reasonCodes.push('partial_lexical_support');
      if (entityEval.matched.length > 0) reasonCodes.push('entity_match');
      confidence = Math.min(82, Math.round(40 + chosenCandidate.score * 46));
      explanation = `Partially overlaps ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}), but lacks complete lexical or qualifier alignment to treat as fully verified.`;
      suggestedFix = `Tighten phrasing and cite ${chosenCandidate.clause.docTitle} (${chosenCandidate.clause.sectionTitle}) directly.`;
    }

    const orderedEvidence = [chosenCandidate, ...retrieved.filter((r) => r.clause.id !== chosenCandidate.clause.id)]
      .slice(0, 3)
      .map((r) => toEvidenceSpan(r.clause, r.score, r.matchedTerms));

    return {
      claim,
      verdict,
      nlpVerdict: verdict,
      confidence,
      nlpConfidence: confidence,
      reasonCodes,
      explanation,
      evidence: orderedEvidence,
      conflictDetails,
      suggestedFix,
    };
  });
}
