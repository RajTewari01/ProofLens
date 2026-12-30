// Lightweight client-side tokenizer, stemmer, legal/technical synonym mapper, and domain classifier.

import type { RiskDomain } from '../../types';

export const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'once',
  'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can',
  'will', 'just', 'don', 'should', 'now', 'of', 'is', 'am', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'this', 'that', 'these', 'those', 'it', 'its',
  'as', 'we', 'our', 'they', 'their', 'them', 'he', 'she', 'his', 'her', 'you', 'your', 'which',
  'who', 'whom', 'whose', 'also', 'would', 'could', 'within', 'upon', 'pursuant', 'thereof',
  'herein', 'hereby', 'whereas', 'section', 'clause', 'article', 'agreement', 'party', 'parties',
]);

// Domain synonyms collapse related legal/enterprise/research phrasing to canonical concepts
const SYNONYM_MAP: Record<string, string> = {
  terminate: 'terminat',
  termination: 'terminat',
  terminated: 'terminat',
  cancel: 'terminat',
  cancellation: 'terminat',
  rescind: 'terminat',
  indemnify: 'indemn',
  indemnification: 'indemn',
  indemnifies: 'indemn',
  indemnified: 'indemn',
  reimburse: 'indemn',
  confidential: 'confident',
  confidentiality: 'confident',
  nondisclosure: 'confident',
  nda: 'confident',
  liability: 'liabil',
  liabilities: 'liabil',
  liable: 'liabil',
  cap: 'cap',
  capped: 'cap',
  ceiling: 'cap',
  maximum: 'cap',
  aggregate: 'aggreg',
  damages: 'damag',
  invoice: 'pay',
  invoiced: 'pay',
  invoicing: 'pay',
  payment: 'pay',
  payments: 'pay',
  payable: 'pay',
  remit: 'pay',
  due: 'due',
  fee: 'fee',
  fees: 'fee',
  charge: 'fee',
  charges: 'fee',
  retain: 'retent',
  retention: 'retent',
  store: 'retent',
  storage: 'retent',
  delete: 'delet',
  deletion: 'delet',
  erase: 'delet',
  erasure: 'delet',
  purge: 'delet',
  destroy: 'delet',
  breach: 'breach',
  incident: 'breach',
  compromise: 'breach',
  notify: 'notif',
  notification: 'notif',
  notice: 'notif',
  inform: 'notif',
  report: 'notif',
  uptime: 'uptime',
  availability: 'uptime',
  sla: 'uptime',
  downtime: 'uptime',
  govern: 'govern',
  governed: 'govern',
  governing: 'govern',
  jurisdiction: 'govern',
  venue: 'govern',
  construed: 'govern',
  laws: 'law',
  renew: 'renew',
  renewal: 'renew',
  renews: 'renew',
  autorenew: 'renew',
  autorenewal: 'renew',
  automatically: 'auto',
  automatic: 'auto',
  encrypt: 'encrypt',
  encrypted: 'encrypt',
  encryption: 'encrypt',
  subprocessor: 'subproc',
  subprocessors: 'subproc',
  affiliate: 'thirdpart',
  affiliates: 'thirdpart',
  vendor: 'thirdpart',
  vendors: 'thirdpart',
  intellectual: 'ip',
  ownership: 'own',
  owns: 'own',
  owned: 'own',
  assign: 'assign',
  assigned: 'assign',
  license: 'licens',
  warranty: 'warrant',
  warranties: 'warrant',
  guarantee: 'warrant',
  guarantees: 'warrant',
  patients: 'participant',
  subjects: 'participant',
  participants: 'participant',
  enrollees: 'participant',
  cohort: 'participant',
  placebo: 'control',
  accuracy: 'accur',
  mortality: 'mortal',
  reduction: 'reduc',
  reduced: 'reduc',
  decreased: 'reduc',
  decrease: 'reduc',
  increase: 'increas',
  increased: 'increas',
  improved: 'improv',
  improvement: 'improv',
  share: 'share',
  shared: 'share',
  sharing: 'share',
  disclose: 'share',
  disclosed: 'share',
  disclosure: 'share',
  sell: 'sell',
  sold: 'sell',
  monetize: 'sell',
  optout: 'optout',
  unsubscribe: 'optout',
  unlimited: 'unlimit',
  uncapped: 'unlimit',
};

export function simpleStem(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return '';
  if (SYNONYM_MAP[clean]) return SYNONYM_MAP[clean];
  if (clean.length <= 3) return clean;

  let w = clean;
  if (w.endsWith('ications')) w = w.slice(0, -6) + 'y';
  else if (w.endsWith('ation')) w = w.slice(0, -5) + 'at';
  else if (w.endsWith('ment')) w = w.slice(0, -4);
  else if (w.endsWith('ness')) w = w.slice(0, -4);
  else if (w.endsWith('ies') && w.length > 4) w = w.slice(0, -3) + 'y';
  else if (w.endsWith('ing') && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith('ed') && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith('es') && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) w = w.slice(0, -1);

  if (SYNONYM_MAP[w]) return SYNONYM_MAP[w];
  return w;
}

export function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/auto-renew(al|s)?/g, 'autorenew$1')
    .replace(/opt-out/g, 'optout')
    .replace(/non-disclosure/g, 'nondisclosure')
    .replace(/third[\s-]part(y|ies)/g, 'thirdpart')
    .replace(/sub-processor(s)?/g, 'subprocessor$1');
  const matches = normalized.match(/[a-z0-9%$€£₹]+(?:[.,/-][a-z0-9]+)*/g);
  if (!matches) return [];
  return matches
    .map((m) => m.replace(/^[.,/-]+|[.,/-]+$/g, ''))
    .filter((m) => m.length >= 2 && !STOPWORDS.has(m));
}

export function stemTokens(tokens: string[]): string[] {
  return tokens.map(simpleStem).filter((s) => s.length >= 2 && !STOPWORDS.has(s));
}

export function buildBigrams(stems: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < stems.length - 1; i++) {
    out.push(`${stems[i]}_${stems[i + 1]}`);
  }
  return out;
}

const DOMAIN_RULES: Array<{ domain: RiskDomain; patterns: RegExp[] }> = [
  {
    domain: 'breach_notice',
    patterns: [
      /\b(security\s+incident|data\s+breach|personal\s+data\s+breach|unauthorized\s+access|breach\s+notification|incident\s+response)\b/i,
      /\b(notify|notification|report)\b.{0,50}\b(breach|incident|unauthorized)\b/i,
    ],
  },
  {
    domain: 'liability',
    patterns: [
      /\b(limitation\s+of\s+liability|liability\s+cap|aggregate\s+liability|maximum\s+liability|cap\s+on\s+liability|total\s+liability|unlimited\s+liability|uncapped\s+liability|consequential\s+damages)\b/i,
      /\bliab(le|ility)\b.{0,45}\b(exceed|cap|limit|damages|fees)\b/i,
    ],
  },
  {
    domain: 'indemnification',
    patterns: [
      /\b(indemnif(y|ies|ied|ication)|hold\s+harmless|defend\s+and\s+indemnify)\b/i,
    ],
  },
  {
    domain: 'payment',
    patterns: [
      /\b(net\s+\d+|payment\s+terms|invoic(e|ed|es|ing)|late\s+fee|late\s+payment|interest\s+rate|subscription\s+fee|annual\s+fee|payable\s+within|remit\s+payment|billing\s+cycle)\b/i,
    ],
  },
  {
    domain: 'renewal',
    patterns: [
      /\b(auto[- ]?renew(al|s|ed|ing)?|automatically\s+renew|evergreen|non-renewal|opt[- ]?out\s+of\s+renewal|renewal\s+term|written\s+renewal)\b/i,
    ],
  },
  {
    domain: 'termination',
    patterns: [
      /\b(terminat(e|es|ed|ion)|for\s+convenience|for\s+cause|cure\s+period|wind[- ]?down|cancel(lation)?\s+notice)\b/i,
    ],
  },
  {
    domain: 'sla_uptime',
    patterns: [
      /\b(sla|service\s+level|uptime|availability|downtime|service\s+credit|monthly\s+availability|99\.\d+%)\b/i,
    ],
  },
  {
    domain: 'governing_law',
    patterns: [
      /\b(governing\s+law|governed\s+by|jurisdiction|exclusive\s+venue|construed\s+in\s+accordance|courts\s+of|arbitration|laws\s+of\s+the\s+state)\b/i,
    ],
  },
  {
    domain: 'data_privacy',
    patterns: [
      /\b(data\s+retention|retain(ed)?\s+(customer\s+)?data|personal\s+data|gdpr|ccpa|cpra|sub-?processor|data\s+subject|delet(e|ion)\s+of\s+data|purge|backup\s+retention|opt[- ]?out|sell\s+(personal\s+)?data|third[- ]?part(y|ies))\b/i,
    ],
  },
  {
    domain: 'security',
    patterns: [
      /\b(encrypt(ed|ion)?|aes[-\s]?(128|256)|tls\s*1?\.\d|soc\s*2|iso\s*27001|hipaa|pci[-\s]?dss|penetration\s+test|zero[-\s]?trust|mfa|sso|kms|key\s+rotation|rbac)\b/i,
    ],
  },
  {
    domain: 'confidentiality',
    patterns: [
      /\b(confidential(ity)?|non-?disclosure|trade\s+secret|proprietary\s+information|nda)\b/i,
    ],
  },
  {
    domain: 'ip_ownership',
    patterns: [
      /\b(intellectual\s+property|ip\s+ownership|work\s+made\s+for\s+hire|derivative\s+work|pre-existing\s+ip|exclusive\s+license|customer\s+content|model\s+training|train(ing)?\s+(its|our|ai)?\s*model)\b/i,
    ],
  },
  {
    domain: 'warranty',
    patterns: [
      /\b(warrant(y|ies|s)|as-?is|fitness\s+for\s+a\s+particular\s+purpose|merchantability|disclaims?\s+all)\b/i,
    ],
  },
  {
    domain: 'methodology',
    patterns: [
      /\b(n\s*=\s*\d+|sample\s+size|participants?|patients?|cohort|randomized|placebo|control\s+group|p\s*[<=>]\s*0?\.\d+|confidence\s+interval|clinical\s+trial|benchmark|evaluation\s+set|baseline|f1|accuracy|latency|hallucination|mortality|adverse\s+event)\b/i,
    ],
  },
  {
    domain: 'scope',
    patterns: [
      /\b(scope\s+of\s+work|deliverables?|eligibility|seats?|users?|authorized\s+users|regions?|deployment|on-?premise|single[- ]tenant|multi[- ]tenant)\b/i,
    ],
  },
];

export function classifyDomains(text: string, sectionTitle = ''): RiskDomain[] {
  const combined = `${sectionTitle} ${text}`;
  const matched: RiskDomain[] = [];
  for (const rule of DOMAIN_RULES) {
    if (rule.patterns.some((re) => re.test(combined))) {
      matched.push(rule.domain);
    }
  }
  return matched.length > 0 ? matched : ['general'];
}

export function jaccardSimilarity(a: Iterable<string>, b: Iterable<string>): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
