// ConflictLens — Cross-document contradiction & coverage auditor.

import {
  DOMAIN_LABELS,
  type ClauseSegment,
  type ConflictFinding,
  type ConflictSeverity,
  type ConflictType,
  type DomainCoverageCell,
  type ExtractedEntity,
  type ParsedDocument,
  type RiskDomain,
} from '../../types';
import { formatDurationCompact } from './entities';
import { cosineStemSimilarity } from './retrieval';

function severityRank(s: ConflictSeverity): number {
  return s === 'critical' ? 4 : s === 'high' ? 3 : s === 'medium' ? 2 : 1;
}

function severityForDomain(domain: RiskDomain, type: ConflictType): ConflictSeverity {
  if (
    type === 'polarity_obligation' &&
    (domain === 'liability' || domain === 'data_privacy' || domain === 'breach_notice' || domain === 'security' || domain === 'ip_ownership')
  ) {
    return 'critical';
  }
  if (domain === 'liability' || domain === 'breach_notice' || domain === 'data_privacy' || domain === 'indemnification') {
    return type === 'numeric_money' || type === 'duration_deadline' || type === 'polarity_obligation'
      ? 'critical'
      : 'high';
  }
  if (domain === 'payment' || domain === 'renewal' || domain === 'termination' || domain === 'security' || domain === 'methodology') {
    return 'high';
  }
  if (domain === 'governing_law' || domain === 'sla_uptime' || domain === 'warranty') {
    return 'medium';
  }
  return 'medium';
}

function hasDomainOverlap(a: ClauseSegment, b: ClauseSegment): RiskDomain | null {
  for (const d of a.domains) {
    if (d !== 'general' && b.domains.includes(d)) return d;
  }
  return null;
}

// Guard against comparing unrelated numeric metrics in the same domain (e.g. annual subscription fee vs late fee)
function numericContextCompatible(a: ClauseSegment, b: ClauseSegment, type: ConflictType): boolean {
  const ta = a.text.toLowerCase();
  const tb = b.text.toLowerCase();

  if (type === 'duration_deadline') {
    const groups = [
      /\b(net\s*\d+|payment|invoice|payable|remit)\b/,
      /\b(breach|incident|unauthorized|security\s+event)\b/,
      /\b(renew|non-renewal|opt[- ]?out)\b/,
      /\b(terminat|cancel|convenience|cure)\b/,
      /\b(retain|retention|delet|purge|eras|backup)\b/,
    ];
    const ga = groups.map((re) => re.test(ta));
    const gb = groups.map((re) => re.test(tb));
    if (ga.some(Boolean) && gb.some(Boolean)) {
      return ga.some((v, i) => v && gb[i]);
    }
  }

  if (type === 'percentage_rate') {
    const slaA = /\b(uptime|availability|sla)\b/.test(ta);
    const slaB = /\b(uptime|availability|sla)\b/.test(tb);
    const lateA = /\b(late|interest|penalty|overdue)\b/.test(ta);
    const lateB = /\b(late|interest|penalty|overdue)\b/.test(tb);
    if ((slaA && lateB) || (lateA && slaB)) return false;
  }

  return true;
}

function findEntities(c: ClauseSegment, t: ExtractedEntity['type']): ExtractedEntity[] {
  return c.entities.filter((e) => e.type === t);
}

function detectPairConflict(a: ClauseSegment, b: ClauseSegment): Omit<ConflictFinding, 'id'> | null {
  const sharedDomain = hasDomainOverlap(a, b);
  const cos = cosineStemSimilarity(a.stems, b.stems);

  if (!sharedDomain && cos < 0.34) return null;
  if (sharedDomain && cos < 0.14) {
    // Allow strong structured conflicts inside the same explicit domain (e.g. Governing Law: Delaware vs New York)
    const isStrongStructuredDomain =
      sharedDomain === 'governing_law' ||
      sharedDomain === 'breach_notice' ||
      sharedDomain === 'sla_uptime' ||
      sharedDomain === 'liability' ||
      sharedDomain === 'renewal' ||
      sharedDomain === 'data_privacy';
    if (!isStrongStructuredDomain) return null;
  }

  const domain: RiskDomain = sharedDomain ?? a.primaryDomain;
  const domainLabel = DOMAIN_LABELS[domain];
  const confidenceBase = Math.min(96, Math.round(58 + cos * 38));

  // 1. Governing Law / Jurisdiction mismatch
  if (domain === 'governing_law') {
    const ja = findEntities(a, 'jurisdiction');
    const jb = findEntities(b, 'jurisdiction');
    if (ja.length > 0 && jb.length > 0) {
      const setA = new Set(ja.map((e) => e.normalized));
      const setB = new Set(jb.map((e) => e.normalized));
      const shared = [...setA].some((x) => setB.has(x));
      if (!shared) {
        const va = ja[0].normalized;
        const vb = jb[0].normalized;
        const sev = severityForDomain(domain, 'jurisdiction');
        return {
          type: 'jurisdiction',
          domain,
          severity: sev,
          nlpSeverity: sev,
          confidence: Math.max(confidenceBase, 91),
          title: `Governing law mismatch: ${va} vs. ${vb}`,
          summary: `${a.docTitle} designates ${va} law/venue, while ${b.docTitle} designates ${vb}.`,
          sideA: {
            clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
            text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ja[0].raw,
          },
          sideB: {
            clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
            text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: jb[0].raw,
          },
          differenceHighlight: `${va}  ≠  ${vb}`,
          recommendation: `Harmonize governing law and exclusive venue across ${a.docTitle} and ${b.docTitle} via explicit order-of-precedence clause.`,
        };
      }
    }
  }

  // 2. Monetary Cap / Amount conflicts
  const ma = findEntities(a, 'money');
  const mb = findEntities(b, 'money');
  if (ma.length > 0 && mb.length > 0 && domain !== 'scope') {
    const ea = ma[0];
    const eb = mb[0];
    if (
      ea.unit === eb.unit &&
      ea.numericValue !== undefined &&
      eb.numericValue !== undefined &&
      Math.abs(ea.numericValue - eb.numericValue) > 1 &&
      numericContextCompatible(a, b, 'numeric_money')
    ) {
      // Avoid flagging an annual subscription fee vs a tiny late-fee admin charge
      const ratio = Math.max(ea.numericValue, eb.numericValue) / Math.max(1, Math.min(ea.numericValue, eb.numericValue));
      if (domain === 'liability' || ratio <= 20) {
        const sev = severityForDomain(domain, 'numeric_money');
        return {
          type: 'numeric_money',
          domain,
          severity: sev,
          nlpSeverity: sev,
          confidence: Math.max(confidenceBase, 86),
          title: `${domainLabel} amount conflict: ${ea.raw} vs. ${eb.raw}`,
          summary: `${a.docTitle} specifies ${ea.normalized} (${ea.raw}) while ${b.docTitle} specifies ${eb.normalized} (${eb.raw}).`,
          sideA: {
            clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
            text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ea.raw,
          },
          sideB: {
            clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
            text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: eb.raw,
          },
          differenceHighlight: `${ea.raw}  ≠  ${eb.raw}`,
          recommendation: `Confirm which monetary limit controls under the Order of Precedence and align both documents.`,
        };
      }
    }
  }

  // 3. Duration / Timeline / Notice conflicts
  const da = findEntities(a, 'duration');
  const db = findEntities(b, 'duration');
  if (da.length > 0 && db.length > 0 && numericContextCompatible(a, b, 'duration_deadline')) {
    // Pick the most salient duration pair that differs (skip "12 months" fees-paid multiplier when comparing notice windows if better match exists)
    for (const ea of da) {
      for (const eb of db) {
        if (ea.numericValue === undefined || eb.numericValue === undefined) continue;
        // Skip unrelated huge gaps in liability clauses like "12 months prior" vs "$250k"
        if (domain === 'liability' && Math.max(ea.numericValue, eb.numericValue) > 400 && Math.min(ea.numericValue, eb.numericValue) < 30) {
          continue;
        }
        const diff = Math.abs(ea.numericValue - eb.numericValue);
        if (diff >= 1) {
          const sev = severityForDomain(domain, 'duration_deadline');
          return {
            type: 'duration_deadline',
            domain,
            severity: sev,
            nlpSeverity: sev,
            confidence: Math.max(confidenceBase, 84),
            title: `${domainLabel} window conflict: ${ea.raw} vs. ${eb.raw}`,
            summary: `${a.docTitle} mandates ${formatDurationCompact(ea.numericValue)} (${ea.raw}), whereas ${b.docTitle} specifies ${formatDurationCompact(eb.numericValue)} (${eb.raw}).`,
            sideA: {
              clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
              text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ea.raw,
            },
            sideB: {
              clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
              text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: eb.raw,
            },
            differenceHighlight: `${ea.raw}  ≠  ${eb.raw}`,
            recommendation: `Reconcile the timeline to a single unambiguous SLA/notice deadline across both documents.`,
          };
        }
      }
    }
  }

  // 4. Percentage / Rate / SLA conflicts
  const pa = findEntities(a, 'percentage');
  const pb = findEntities(b, 'percentage');
  if (pa.length > 0 && pb.length > 0 && numericContextCompatible(a, b, 'percentage_rate')) {
    const ea = pa[0];
    const eb = pb[0];
    if (
      ea.numericValue !== undefined &&
      eb.numericValue !== undefined &&
      Math.abs(ea.numericValue - eb.numericValue) >= 0.04
    ) {
      const sev = severityForDomain(domain, 'percentage_rate');
      return {
        type: 'percentage_rate',
        domain,
        severity: sev,
        nlpSeverity: sev,
        confidence: Math.max(confidenceBase, 85),
        title: `${domainLabel} rate conflict: ${ea.raw} vs. ${eb.raw}`,
        summary: `${a.docTitle} commits to ${ea.raw}, whereas ${b.docTitle} states ${eb.raw}.`,
        sideA: {
          clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
          text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ea.raw,
        },
        sideB: {
          clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
          text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: eb.raw,
        },
        differenceHighlight: `${ea.raw}  ≠  ${eb.raw}`,
        recommendation: `Align percentage threshold / SLA target across ${a.docTitle} and ${b.docTitle}.`,
      };
    }
  }

  // 5. Sample Size conflicts (for research & benchmarks)
  const sa = findEntities(a, 'sample_size');
  const sb = findEntities(b, 'sample_size');
  if (sa.length > 0 && sb.length > 0 && cos >= 0.25) {
    const ea = sa[0];
    const eb = sb[0];
    if (ea.numericValue !== undefined && eb.numericValue !== undefined && ea.numericValue !== eb.numericValue) {
      const sev = severityForDomain('methodology', 'sample_size');
      return {
        type: 'sample_size',
        domain: 'methodology',
        severity: sev,
        nlpSeverity: sev,
        confidence: Math.max(confidenceBase, 82),
        title: `Cohort / sample size conflict: ${ea.raw} vs. ${eb.raw}`,
        summary: `${a.docTitle} cites ${ea.normalized} (${ea.raw}), while ${b.docTitle} reports ${eb.normalized} (${eb.raw}).`,
        sideA: {
          clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
          text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ea.raw,
        },
        sideB: {
          clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
          text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: eb.raw,
        },
        differenceHighlight: `${ea.normalized}  ≠  ${eb.normalized}`,
        recommendation: `Verify whether one document references enrolled vs. evaluable subset and state both explicitly.`,
      };
    }
  }

  // 6. Explicit Date conflicts on matching topic clauses
  const dtA = findEntities(a, 'date');
  const dtB = findEntities(b, 'date');
  if (dtA.length > 0 && dtB.length > 0 && cos >= 0.32) {
    const ea = dtA[0];
    const eb = dtB[0];
    if (ea.normalized !== eb.normalized) {
      return {
        type: 'date_mismatch',
        domain,
        severity: 'high',
        nlpSeverity: 'high',
        confidence: Math.max(confidenceBase, 80),
        title: `Date discrepancy: ${ea.raw} vs. ${eb.raw}`,
        summary: `${a.docTitle} references ${ea.normalized} (${ea.raw}), while ${b.docTitle} references ${eb.normalized} (${eb.raw}).`,
        sideA: {
          clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
          text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: ea.raw,
        },
        sideB: {
          clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
          text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: eb.raw,
        },
        differenceHighlight: `${ea.normalized}  ≠  ${eb.normalized}`,
        recommendation: `Reconcile effective, milestone, or expiration dates prior to execution.`,
      };
    }
  }

  // 7. Obligation Polarity / Direct Contradiction (e.g., "shall not share" vs "may share with affiliates", "unlimited" vs "capped")
  const ta = a.text.toLowerCase();
  const tb = b.text.toLowerCase();
  const specificOpposition: Array<{ test: [RegExp, RegExp]; label: string; diffLabel?: string }> = [
    {
      test: [/\b(unlimited|uncapped|without\s+limit)\b/, /\b(capped|limit(?:ed)?\s+to|shall\s+not\s+exceed|maximum\s+aggregate)\b/],
      label: 'Unlimited vs. capped liability',
      diffLabel: 'UNLIMITED  vs  CAPPED',
    },
    {
      test: [
        /\b(never|shall\s+not|does\s+not|do\s+not|prohibits?|prohibited|forbids?|will\s+not)\b.{0,45}\b(share|sharing|sell|disclose|disclosing|transfer|provide)\b/,
        /\b(may|can|permitted\s+to|reserves?\s+the\s+right\s+to|will)\b.{0,35}\b(share|sharing|sell|disclose|disclosing|transfer|provide)\b/,
      ],
      label: 'Prohibited vs. permitted data sharing',
      diffLabel: 'PROHIBITED  vs  PERMITTED',
    },
    {
      test: [
        /\b(never|shall\s+not|does\s+not|do\s+not|will\s+not)\b.{0,35}\b(train|use\s+customer\s+data\s+for\s+training)\b/,
        /\b(may|can|permitted|used\s+to|reserves?\s+the\s+right)\b.{0,40}\b(train|improve\s+(?:our|its)\s+(?:internal\s+)?(?:risk-scoring\s+)?(?:ai\s+)?models?)\b/,
      ],
      label: 'No-training guarantee vs. model training permission',
      diffLabel: 'NO TRAINING  vs  ALLOWED',
    },
    {
      test: [/\b(does\s+not|will\s+not|no|not)\b.{0,22}\b(auto-?renew|automatically\s+renew)\b/, /\b(will\s+automatically\s+renew|automatically\s+renews?|auto-?renew(?:s|ed)?)\b/],
      label: 'No auto-renewal vs. automatic renewal',
      diffLabel: 'NO AUTO-RENEW  vs  AUTO-RENEW',
    },
    {
      test: [/\b(aes[-\s]?256)\b/, /\b(aes[-\s]?128|unencrypted|plaintext)\b/],
      label: 'Encryption standard mismatch',
      diffLabel: 'AES-256  ≠  AES-128',
    },
  ];

  for (const rule of specificOpposition) {
    const [r1, r2] = rule.test;
    if ((r1.test(ta) && r2.test(tb)) || (r2.test(ta) && r1.test(tb))) {
      const sev = severityForDomain(domain, 'polarity_obligation');
      return {
        type: 'polarity_obligation',
        domain,
        severity: sev,
        nlpSeverity: sev,
        confidence: Math.max(confidenceBase, 83),
        title: `${domainLabel}: ${rule.label}`,
        summary: `${a.docTitle} and ${b.docTitle} make opposing commitments on the same topic.`,
        sideA: {
          clauseId: a.id, docId: a.docId, docTitle: a.docTitle, sectionTitle: a.sectionTitle,
          text: a.text, startOffset: a.startOffset, endOffset: a.endOffset, highlightValue: rule.diffLabel?.split(/\s+(?:vs|≠)\s+/)[0],
        },
        sideB: {
          clauseId: b.id, docId: b.docId, docTitle: b.docTitle, sectionTitle: b.sectionTitle,
          text: b.text, startOffset: b.startOffset, endOffset: b.endOffset, highlightValue: rule.diffLabel?.split(/\s+(?:vs|≠)\s+/)[1],
        },
        differenceHighlight: rule.diffLabel ?? `${a.polarity.toUpperCase()}  vs  ${b.polarity.toUpperCase()}`,
        recommendation: `Resolve the contradictory commitment explicitly before publishing or signing.`,
      };
    }
  }

  return null;
}

export function auditConflicts(parsedDocs: ParsedDocument[]): ConflictFinding[] {
  const rawFindings: ConflictFinding[] = [];
  const seenKey = new Set<string>();
  let idx = 0;

  for (let i = 0; i < parsedDocs.length; i++) {
    for (let j = i + 1; j < parsedDocs.length; j++) {
      const docA = parsedDocs[i];
      const docB = parsedDocs[j];
      for (const ca of docA.clauses) {
        for (const cb of docB.clauses) {
          const result = detectPairConflict(ca, cb);
          if (!result) continue;

          // Deduplicate near-identical findings across same domain + doc pair + highlight
          const dedupKey = `${[docA.doc.id, docB.doc.id].sort().join('|')}::${result.domain}::${result.type}::${result.differenceHighlight}`;
          if (seenKey.has(dedupKey)) continue;
          seenKey.add(dedupKey);

          idx++;
          rawFindings.push({
            ...result,
            id: `conflict-${idx}`,
          });
        }
      }
    }
  }

  return rawFindings.sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || b.confidence - a.confidence);
}

export function buildCoverageMatrix(parsedDocs: ParsedDocument[], conflicts: ConflictFinding[]) {
  const domainCounts = new Map<RiskDomain, number>();
  for (const pd of parsedDocs) {
    for (const c of pd.clauses) {
      if (c.primaryDomain === 'general') continue;
      domainCounts.set(c.primaryDomain, (domainCounts.get(c.primaryDomain) ?? 0) + 1);
    }
  }
  const domains = Array.from(domainCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([d]) => d);

  const cells: Record<string, DomainCoverageCell> = {};
  for (const pd of parsedDocs) {
    for (const domain of domains) {
      const clauseCount = pd.clauses.filter((c) => c.domains.includes(domain)).length;
      const conflictCount = conflicts.filter(
        (cf) => cf.domain === domain && (cf.sideA.docId === pd.doc.id || cf.sideB.docId === pd.doc.id)
      ).length;
      const key = `${pd.doc.id}::${domain}`;
      cells[key] = {
        docId: pd.doc.id,
        docTitle: pd.doc.title,
        domain,
        status: conflictCount > 0 ? 'conflict' : clauseCount > 0 ? 'covered' : 'missing',
        clauseCount,
        conflictCount,
      };
    }
  }

  return {
    domains,
    docs: parsedDocs.map((p) => ({ id: p.doc.id, title: p.doc.title })),
    cells,
  };
}
