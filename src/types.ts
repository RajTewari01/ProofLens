export type DocumentKind = 'contract' | 'policy' | 'spec' | 'research' | 'memo' | 'other';

export type RiskDomain =
  | 'liability'
  | 'payment'
  | 'termination'
  | 'confidentiality'
  | 'data_privacy'
  | 'breach_notice'
  | 'sla_uptime'
  | 'governing_law'
  | 'ip_ownership'
  | 'indemnification'
  | 'renewal'
  | 'warranty'
  | 'security'
  | 'methodology'
  | 'scope'
  | 'general';

export const DOMAIN_LABELS: Record<RiskDomain, string> = {
  liability: 'Liability Cap',
  payment: 'Payment Terms',
  termination: 'Termination & Notice',
  confidentiality: 'Confidentiality',
  data_privacy: 'Data Retention & Privacy',
  breach_notice: 'Breach Notification',
  sla_uptime: 'SLA & Uptime',
  governing_law: 'Governing Law & Venue',
  ip_ownership: 'IP Ownership',
  indemnification: 'Indemnification',
  renewal: 'Auto-Renewal',
  warranty: 'Warranty',
  security: 'Security & Encryption',
  methodology: 'Sample & Findings',
  scope: 'Scope & Obligations',
  general: 'General',
};

export type EntityType =
  | 'money'
  | 'duration'
  | 'percentage'
  | 'date'
  | 'jurisdiction'
  | 'obligation'
  | 'negation'
  | 'sample_size'
  | 'standard';

export type ObligationPolarity = 'mandatory' | 'prohibited' | 'permissive' | 'neutral';

export interface ExtractedEntity {
  type: EntityType;
  raw: string;
  normalized: string;
  numericValue?: number;
  unit?: string;
  start: number;
  end: number;
}

export interface ClauseSegment {
  id: string;
  docId: string;
  docTitle: string;
  sectionTitle: string;
  index: number;
  text: string;
  startOffset: number;
  endOffset: number;
  domains: RiskDomain[];
  primaryDomain: RiskDomain;
  polarity: ObligationPolarity;
  entities: ExtractedEntity[];
  tokens: string[];
  stems: string[];
}

export interface SourceDocument {
  id: string;
  title: string;
  fileName?: string;
  kind: DocumentKind;
  content: string;
  wordCount: number;
  addedAt: string;
}

export interface ParsedDocument {
  doc: SourceDocument;
  clauses: ClauseSegment[];
  domains: RiskDomain[];
  entitySummary: Record<EntityType, number>;
}

export type ClaimVerdict = 'supported' | 'partial' | 'contradicted' | 'unsupported';

export type ReasonCode =
  | 'exact_quote_match'
  | 'high_lexical_support'
  | 'partial_lexical_support'
  | 'entity_match'
  | 'number_mismatch'
  | 'money_mismatch'
  | 'duration_mismatch'
  | 'percentage_mismatch'
  | 'date_mismatch'
  | 'sample_size_mismatch'
  | 'polarity_conflict'
  | 'jurisdiction_mismatch'
  | 'missing_caveat'
  | 'no_relevant_evidence'
  | 'llm_verified'
  | 'llm_refined';

export const REASON_LABELS: Record<ReasonCode, string> = {
  exact_quote_match: 'Direct quote match',
  high_lexical_support: 'Strong evidence match',
  partial_lexical_support: 'Partial overlap',
  entity_match: 'Key values verified',
  number_mismatch: 'Numeric mismatch',
  money_mismatch: 'Amount mismatch',
  duration_mismatch: 'Timeline mismatch',
  percentage_mismatch: 'Rate mismatch',
  date_mismatch: 'Date mismatch',
  sample_size_mismatch: 'Sample size mismatch',
  polarity_conflict: 'Polarity conflict',
  jurisdiction_mismatch: 'Jurisdiction mismatch',
  missing_caveat: 'Missing caveat',
  no_relevant_evidence: 'No evidence found',
  llm_verified: 'AI confirmed',
  llm_refined: 'AI refined',
};

export interface EvidenceSpan {
  clauseId: string;
  docId: string;
  docTitle: string;
  sectionTitle: string;
  text: string;
  startOffset: number;
  endOffset: number;
  score: number;
  matchedTerms: string[];
}

export interface AtomicClaim {
  id: string;
  index: number;
  text: string;
  domains: RiskDomain[];
  entities: ExtractedEntity[];
  polarity: ObligationPolarity;
  citedDocHint?: string;
}

export interface ModelClaimVote {
  provider: ByokProvider;
  providerLabel: string;
  model: string;
  verdict: ClaimVerdict;
  confidence: number;
  rationale: string;
  suggestedFix?: string;
}

export interface ClaimResult {
  claim: AtomicClaim;
  verdict: ClaimVerdict;
  nlpVerdict: ClaimVerdict;
  confidence: number;
  nlpConfidence: number;
  reasonCodes: ReasonCode[];
  explanation: string;
  evidence: EvidenceSpan[];
  conflictDetails: string[];
  suggestedFix?: string;
  refinedByLlm?: boolean;
  llmRationale?: string;
  llmModel?: string;
  modelVotes?: ModelClaimVote[];
}

export type ConflictSeverity = 'critical' | 'high' | 'medium' | 'low';

export type ConflictType =
  | 'numeric_money'
  | 'duration_deadline'
  | 'percentage_rate'
  | 'date_mismatch'
  | 'jurisdiction'
  | 'polarity_obligation'
  | 'sample_size'
  | 'semantic_contradiction';

export const CONFLICT_TYPE_LABELS: Record<ConflictType, string> = {
  numeric_money: 'Amount / Cap Conflict',
  duration_deadline: 'Timeline / Notice Conflict',
  percentage_rate: 'Rate / Metric Conflict',
  date_mismatch: 'Date Conflict',
  jurisdiction: 'Jurisdiction Conflict',
  polarity_obligation: 'Obligation / Negation Conflict',
  sample_size: 'Sample Size Conflict',
  semantic_contradiction: 'Semantic Contradiction',
};

export interface ClauseConflictSide {
  clauseId: string;
  docId: string;
  docTitle: string;
  sectionTitle: string;
  text: string;
  startOffset: number;
  endOffset: number;
  highlightValue?: string;
}

export interface ModelConflictVote {
  provider: ByokProvider;
  providerLabel: string;
  model: string;
  severity: ConflictSeverity;
  rationale: string;
  falsePositive?: boolean;
}

export interface ConflictFinding {
  id: string;
  type: ConflictType;
  domain: RiskDomain;
  severity: ConflictSeverity;
  nlpSeverity: ConflictSeverity;
  confidence: number;
  title: string;
  summary: string;
  sideA: ClauseConflictSide;
  sideB: ClauseConflictSide;
  differenceHighlight: string;
  recommendation: string;
  refinedByLlm?: boolean;
  llmRationale?: string;
  llmModel?: string;
  modelVotes?: ModelConflictVote[];
}

export interface DomainCoverageCell {
  docId: string;
  docTitle: string;
  domain: RiskDomain;
  status: 'covered' | 'conflict' | 'missing';
  clauseCount: number;
  conflictCount: number;
}

export interface ModelRunOutcome {
  provider: ByokProvider;
  providerLabel: string;
  model: string;
  ok: boolean;
  latencyMs: number;
  error?: string;
  safeRewrite?: string;
}

export interface AuditSummary {
  matterId: string;
  matterTitle: string;
  analyzedAt: string;
  engineMode: 'nlp' | 'hybrid';
  nlpRuntimeMs: number;
  llmRuntimeMs?: number;
  llmProvider?: ByokProvider;
  llmModel?: string;
  modelsUsed?: ModelRunOutcome[];
  docCount: number;
  clauseCount: number;
  entityCount: number;
  groundingScore: number;
  consistencyScore: number;
  trustScore: number;
  claimCounts: Record<ClaimVerdict, number>;
  conflictCounts: Record<ConflictSeverity, number>;
  safeRewrite?: string;
}

export interface AnalysisResult {
  summary: AuditSummary;
  parsedDocs: ParsedDocument[];
  claims: ClaimResult[];
  conflicts: ConflictFinding[];
  coverageMatrix: {
    domains: RiskDomain[];
    docs: Array<{ id: string; title: string }>;
    cells: Record<string, DomainCoverageCell>;
  };
  llmError?: string;
  llmChangedCount: number;
}

export interface MatterPack {
  id: string;
  title: string;
  category: string;
  description: string;
  documents: SourceDocument[];
  aiResponseTitle: string;
  aiResponse: string;
  isSample?: boolean;
  expectedHighlights?: string[];
}

export type ByokProvider =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'xai'
  | 'custom';

export interface AiProviderSlot {
  provider: ByokProvider;
  enabled: boolean;
  apiKey: string;
  model: string;
  baseUrl: string;
  liveModels: string[];
  lastTestedOk?: boolean;
  lastTestMsg?: string;
}

export interface MultiAiConfig {
  rememberKeys: boolean;
  slots: Record<ByokProvider, AiProviderSlot>;
}

export type AppView = 'audit' | 'sources' | 'aihub';
export type AuditSubTab = 'claims' | 'conflicts' | 'jury';
