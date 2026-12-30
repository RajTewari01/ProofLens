// Segments raw document text into section-aware, offset-accurate ClauseSegments.

import type { ClauseSegment, EntityType, ParsedDocument, RiskDomain, SourceDocument } from '../../types';
import { detectPolarity, extractEntities } from './entities';
import { classifyDomains, stemTokens, tokenize } from './tokenizer';

const HEADING_RE = /^(?:#{1,4}\s+.+|(?:SECTION|ARTICLE|EXHIBIT|SCHEDULE|APPENDIX)\s+[A-Z0-9IVX.]+(?:\s*[:—–.-]\s*.*)?|\d+(?:\.\d+)*\.?\s+[A-Z][A-Za-z0-9 &/'’(),—–-]{2,80})$/;

function isHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 96) return false;
  if (trimmed.endsWith('.') && !/^\d+\./.test(trimmed)) return false;
  if (HEADING_RE.test(trimmed)) return true;
  if (trimmed.length >= 4 && trimmed.length <= 64 && /^[A-Z0-9 &/'’()-]+$/.test(trimmed) && /[A-Z]{2,}/.test(trimmed)) {
    return true;
  }
  return false;
}

function cleanHeading(line: string): string {
  return line.trim().replace(/^#{1,4}\s+/, '').replace(/[:—–-]+\s*$/, '').trim();
}

function splitParagraphIntoSentences(paragraph: string, baseOffset: number): Array<{ text: string; start: number; end: number }> {
  const results: Array<{ text: string; start: number; end: number }> = [];
  // Keep common abbreviations intact (e.g., U.S., Inc., Corp., e.g., i.e., No., Sec., vs., p.)
  const sentenceBreakRe = /(?<![A-Z]\.)(?<!\b(?:Inc|Ltd|LLC|Corp|Co|Mr|Mrs|Ms|Dr|Prof|No|Sec|Art|Vol|vs|e\.g|i\.e|et al|Fig|pp|p))\.(?=\s+[A-Z0-9("“])/g;

  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = sentenceBreakRe.exec(paragraph)) !== null) {
    const endIdx = m.index + 1;
    const raw = paragraph.slice(lastIdx, endIdx);
    const leadingWs = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (trimmed.length >= 18) {
      results.push({
        text: trimmed,
        start: baseOffset + lastIdx + leadingWs,
        end: baseOffset + lastIdx + leadingWs + trimmed.length,
      });
    }
    lastIdx = endIdx;
  }

  const tail = paragraph.slice(lastIdx);
  const leadingWs = tail.length - tail.trimStart().length;
  const trimmedTail = tail.trim();
  if (trimmedTail.length >= 18) {
    results.push({
      text: trimmedTail,
      start: baseOffset + lastIdx + leadingWs,
      end: baseOffset + lastIdx + leadingWs + trimmedTail.length,
    });
  }

  return results;
}

export function parseDocument(doc: SourceDocument): ParsedDocument {
  const text = doc.content;
  const clauses: ClauseSegment[] = [];
  let currentSection = 'Overview';
  let cursor = 0;
  let clauseCounter = 0;

  // Split by blank lines or single lines while tracking exact character offsets
  const blocks = text.split(/\r?\n/);
  let blockStart = 0;
  let paragraphBuf: Array<{ line: string; start: number; end: number }> = [];

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    const pStart = paragraphBuf[0].start;
    const pEnd = paragraphBuf[paragraphBuf.length - 1].end;
    const rawSlice = text.slice(pStart, pEnd);
    const compact = rawSlice.replace(/\s+/g, ' ').trim();
    if (compact.length < 18) {
      paragraphBuf = [];
      return;
    }

    // If paragraph is long (> 300 chars) split into sentence-level clauses for crisp citations
    const pieces =
      rawSlice.length > 260
        ? splitParagraphIntoSentences(rawSlice, pStart)
        : [
            {
              text: rawSlice.trim(),
              start: pStart + (rawSlice.length - rawSlice.trimStart().length),
              end: pStart + rawSlice.trimEnd().length,
            },
          ];

    for (const piece of pieces) {
      const display = piece.text.replace(/\s+/g, ' ').trim();
      if (display.length < 18) continue;
      // If a single clause is still purely a bullet title, keep it if informative
      const cleanDisplay = display.replace(/^[-*•]\s+/, '').trim();
      if (cleanDisplay.length < 14) continue;

      const domains = classifyDomains(cleanDisplay, currentSection);
      const tokens = tokenize(cleanDisplay);
      const stems = stemTokens(tokens);
      const entities = extractEntities(cleanDisplay);
      const polarity = detectPolarity(cleanDisplay);

      clauseCounter++;
      clauses.push({
        id: `${doc.id}-c${clauseCounter}`,
        docId: doc.id,
        docTitle: doc.title,
        sectionTitle: currentSection,
        index: clauseCounter,
        text: cleanDisplay,
        startOffset: piece.start,
        endOffset: piece.end,
        domains,
        primaryDomain: domains[0],
        polarity,
        entities,
        tokens,
        stems,
      });
    }
    paragraphBuf = [];
  };

  for (let i = 0; i < blocks.length; i++) {
    const rawLine = blocks[i];
    const lineEnd = blockStart + rawLine.length;
    const newlineLen = text[lineEnd] === '\r' && text[lineEnd + 1] === '\n' ? 2 : text[lineEnd] === '\n' ? 1 : 0;
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph();
    } else if (isHeadingLine(trimmed)) {
      flushParagraph();
      currentSection = cleanHeading(trimmed);
    } else if (/^[-*•]\s+/.test(trimmed)) {
      flushParagraph();
      paragraphBuf.push({ line: rawLine, start: blockStart, end: lineEnd });
      flushParagraph();
    } else {
      paragraphBuf.push({ line: rawLine, start: blockStart, end: lineEnd });
    }

    blockStart = lineEnd + newlineLen;
    cursor = blockStart;
  }
  flushParagraph();
  void cursor;

  // Fallback if document had very short lines or no clauses extracted
  if (clauses.length === 0 && text.trim().length > 0) {
    const t = text.trim();
    const tokens = tokenize(t);
    clauses.push({
      id: `${doc.id}-c1`,
      docId: doc.id,
      docTitle: doc.title,
      sectionTitle: 'Document',
      index: 1,
      text: t,
      startOffset: 0,
      endOffset: text.length,
      domains: classifyDomains(t),
      primaryDomain: classifyDomains(t)[0],
      polarity: detectPolarity(t),
      entities: extractEntities(t),
      tokens,
      stems: stemTokens(tokens),
    });
  }

  const domainSet = new Set<RiskDomain>();
  const entitySummary: Record<EntityType, number> = {
    money: 0,
    duration: 0,
    percentage: 0,
    date: 0,
    jurisdiction: 0,
    obligation: 0,
    negation: 0,
    sample_size: 0,
    standard: 0,
  };

  for (const c of clauses) {
    for (const d of c.domains) domainSet.add(d);
    for (const e of c.entities) entitySummary[e.type]++;
  }

  return {
    doc,
    clauses,
    domains: Array.from(domainSet),
    entitySummary,
  };
}
