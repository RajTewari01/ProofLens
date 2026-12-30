// Extracts structured legal/technical entities: money, durations, percentages, dates,
// jurisdictions, sample sizes, compliance standards, obligation polarity, and negation cues.

import type { ExtractedEntity, ObligationPolarity } from '../../types';

const WORD_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
};

function parseWrittenOrDigitNumber(raw: string): number | undefined {
  const parenMatch = raw.match(/\((\d[\d,.]*)\)/);
  if (parenMatch) return Number(parenMatch[1].replace(/,/g, ''));

  const digitMatch = raw.match(/\d[\d,.]*/);
  if (digitMatch) {
    const val = Number(digitMatch[0].replace(/,/g, ''));
    if (!Number.isNaN(val)) return val;
  }

  const words = raw.toLowerCase().replace(/-/g, ' ').split(/\s+/);
  let total = 0;
  let matched = false;
  for (const w of words) {
    if (WORD_NUMBERS[w] !== undefined) {
      matched = true;
      if (w === 'hundred' && total > 0) total *= 100;
      else if (w === 'thousand' && total > 0) total *= 1000;
      else total += WORD_NUMBERS[w];
    }
  }
  return matched ? total : undefined;
}

const MONTHS: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

const JURISDICTIONS = [
  'Delaware', 'New York', 'California', 'Texas', 'Washington', 'Massachusetts', 'Illinois',
  'Florida', 'Virginia', 'Colorado', 'Nevada', 'Oregon', 'New Jersey', 'Georgia',
  'England and Wales', 'United Kingdom', 'UK', 'Singapore', 'Ireland', 'Germany',
  'France', 'Netherlands', 'Switzerland', 'India', 'Karnataka', 'Maharashtra', 'Mumbai',
  'Bengaluru', 'New Delhi', 'Canada', 'Ontario', 'European Union',
];

const STANDARDS_RE = /\b(SOC\s*2(?:\s+Type\s+(?:I|II|1|2))?|ISO\s*(?:\/IEC\s*)?27001|ISO\s*27701|HIPAA|PCI[-\s]?DSS|GDPR|CCPA|CPRA|FedRAMP|AES[-\s]?(?:128|192|256)(?:[-\s]?GCM)?|RSA[-\s]?(?:2048|4096)|TLS\s*1?\.[0-3]|SHA[-\s]?256|OAuth\s*2(?:\.0)?|SAML\s*2\.0|Zero[-\s]?Trust)\b/gi;

function toMoneyMultiplier(suffix?: string): number {
  if (!suffix) return 1;
  const s = suffix.toLowerCase();
  if (s === 'k' || s === 'thousand') return 1_000;
  if (s === 'm' || s === 'mm' || s === 'million') return 1_000_000;
  if (s === 'b' || s === 'bn' || s === 'billion') return 1_000_000_000;
  if (s === 'lakh' || s === 'lakhs') return 100_000;
  if (s === 'crore' || s === 'crores') return 10_000_000;
  return 1;
}

function currencyCode(sym: string): string {
  const s = sym.trim().toUpperCase();
  if (s === '$' || s === 'USD' || s === 'US$') return 'USD';
  if (s === '€' || s === 'EUR') return 'EUR';
  if (s === '£' || s === 'GBP') return 'GBP';
  if (s === '₹' || s === 'INR' || s === 'RS.' || s === 'RS') return 'INR';
  return 'USD';
}

function durationToDays(value: number, unitRaw: string): { days: number; unit: string } {
  const u = unitRaw.toLowerCase();
  if (u.startsWith('ms') || u.startsWith('millisec')) return { days: value / 86_400_000, unit: 'ms' };
  if (u.startsWith('sec')) return { days: value / 86_400, unit: 'seconds' };
  if (u.startsWith('min')) return { days: value / 1_440, unit: 'minutes' };
  if (u.startsWith('hour') || u === 'hr' || u === 'hrs') return { days: value / 24, unit: 'hours' };
  if (u.startsWith('day')) return { days: value, unit: 'days' };
  if (u.startsWith('week')) return { days: value * 7, unit: 'weeks' };
  if (u.startsWith('month')) return { days: value * 30, unit: 'months' };
  if (u.startsWith('year') || u.startsWith('yr')) return { days: value * 365, unit: 'years' };
  return { days: value, unit: 'days' };
}

function normalizeIsoDate(match: string): string | undefined {
  // YYYY-MM-DD
  let m = match.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;

  // Month DD, YYYY
  m = match.match(/^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/);
  if (m && MONTHS[m[1].toLowerCase()]) {
    return `${m[3]}-${MONTHS[m[1].toLowerCase()]}-${m[2].padStart(2, '0')}`;
  }

  // DD Month YYYY
  m = match.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (m && MONTHS[m[2].toLowerCase()]) {
    return `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`;
  }

  // MM/DD/YYYY
  m = match.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const first = Number(m[1]);
    const second = Number(m[2]);
    if (first <= 12 && second <= 31) {
      return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    }
  }
  return undefined;
}

function overlapsExisting(existing: ExtractedEntity[], start: number, end: number): boolean {
  return existing.some((e) => start < e.end && end > e.start);
}

export function extractEntities(text: string): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  // 1. Money amounts: $250,000, USD 1.5 million, €100k, ₹50 lakhs
  const moneyRe = /(?:(US\$|USD|EUR|GBP|INR|Rs\.?|\$|€|£|₹)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|mm|b|bn|thousand|million|billion|lakhs?|crores?)?\b)/gi;
  let m: RegExpExecArray | null;
  while ((m = moneyRe.exec(text)) !== null) {
    const code = currencyCode(m[1]);
    const base = Number(m[2].replace(/,/g, ''));
    if (Number.isNaN(base)) continue;
    const total = base * toMoneyMultiplier(m[3]);
    const rawTrimmed = m[0].trim();
    entities.push({
      type: 'money',
      raw: rawTrimmed,
      normalized: `${code} ${total.toLocaleString('en-US', { maximumFractionDigits: 2 })}`,
      numericValue: total,
      unit: code,
      start: m.index,
      end: m.index + rawTrimmed.length,
    });
  }

  // 2. Sample sizes: n=412, n = 1,240, 412 participants / patients
  const sampleRe = /\b(?:n\s*=\s*(\d[\d,]*)|(\d[\d,]*)\s+(?:patients?|participants?|subjects?|enrollees?|respondents?|samples?|evaluations?|documents?|prompts?))\b/gi;
  while ((m = sampleRe.exec(text)) !== null) {
    const numStr = (m[1] || m[2]).replace(/,/g, '');
    const num = Number(numStr);
    if (Number.isNaN(num) || num < 2) continue;
    if (overlapsExisting(entities, m.index, m.index + m[0].length)) continue;
    entities.push({
      type: 'sample_size',
      raw: m[0],
      normalized: `n=${num}`,
      numericValue: num,
      unit: 'count',
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // 3. Percentages: 99.95%, 18.5 percent, 2%
  const pctRe = /\b(\d+(?:\.\d+)?)\s*(%|percent\b)/gi;
  while ((m = pctRe.exec(text)) !== null) {
    const num = Number(m[1]);
    if (Number.isNaN(num)) continue;
    entities.push({
      type: 'percentage',
      raw: m[0].trim(),
      normalized: `${num}%`,
      numericValue: num,
      unit: '%',
      start: m.index,
      end: m.index + m[0].trim().length,
    });
  }

  // 4. Dates
  const dateRe = /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December),?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{4})\b/gi;
  while ((m = dateRe.exec(text)) !== null) {
    const iso = normalizeIsoDate(m[0].replace(/\./g, ''));
    if (!iso) continue;
    entities.push({
      type: 'date',
      raw: m[0],
      normalized: iso,
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // 5. Net payment terms: Net 30, Net-45
  const netRe = /\bNet[\s-]?(\d{1,3})\b/gi;
  while ((m = netRe.exec(text)) !== null) {
    const days = Number(m[1]);
    entities.push({
      type: 'duration',
      raw: m[0],
      normalized: `${days} days`,
      numericValue: days,
      unit: 'days',
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // 6. Durations: 48 hours, thirty (30) days, 12 months, 2 years, 4.2 seconds
  const durRe = /\b((?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety)(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?(?:\s*\(\d+\))?|\d+(?:\.\d+)?)\s*(?:-|\s+)(calendar\s+|business\s+|working\s+)?(milliseconds?|ms|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|yrs?)\b/gi;
  while ((m = durRe.exec(text)) !== null) {
    if (overlapsExisting(entities, m.index, m.index + m[0].length)) continue;
    const val = parseWrittenOrDigitNumber(m[1]);
    if (val === undefined || Number.isNaN(val)) continue;
    const { days, unit } = durationToDays(val, m[3]);
    entities.push({
      type: 'duration',
      raw: m[0].trim(),
      normalized: `${val} ${unit}`,
      numericValue: Number(days.toFixed(6)),
      unit: 'days',
      start: m.index,
      end: m.index + m[0].trim().length,
    });
  }

  // 7. Compliance / Technical Standards
  STANDARDS_RE.lastIndex = 0;
  while ((m = STANDARDS_RE.exec(text)) !== null) {
    if (overlapsExisting(entities, m.index, m.index + m[0].length)) continue;
    entities.push({
      type: 'standard',
      raw: m[0],
      normalized: m[0].toUpperCase().replace(/\s+/g, ' ').replace(/-/g, ' '),
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // 8. Jurisdictions
  for (const j of JURISDICTIONS) {
    const escaped = j.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    while ((m = re.exec(text)) !== null) {
      if (overlapsExisting(entities, m.index, m.index + m[0].length)) continue;
      // Avoid matching "Washington" or "Delaware" only? No, keep it; conflict auditor checks governing_law domain!
      entities.push({
        type: 'jurisdiction',
        raw: m[0],
        normalized: j === 'UK' ? 'United Kingdom' : j,
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }

  // 9. Obligation modals
  const oblRe = /\b(shall\s+not|must\s+not|may\s+not|will\s+not|is\s+prohibited|are\s+prohibited|strictly\s+prohibited|never|cannot|does\s+not|do\s+not|shall|must|is\s+required\s+to|are\s+required\s+to|may|optional|at\s+its\s+option|unlimited|uncapped)\b/gi;
  while ((m = oblRe.exec(text)) !== null) {
    const low = m[0].toLowerCase();
    const isNeg = /not|prohibited|never|cannot/.test(low);
    entities.push({
      type: isNeg ? 'negation' : 'obligation',
      raw: m[0],
      normalized: low.replace(/\s+/g, ' '),
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  return entities.sort((a, b) => a.start - b.start);
}

export function detectPolarity(text: string): ObligationPolarity {
  const low = text.toLowerCase();
  if (/\b(shall\s+not|must\s+not|may\s+not|will\s+not|prohibited|forbidden|strictly\s+forbidden|never\s+(?:share|sell|disclose|retain|train|use|transfer|exceed)|does\s+not\s+(?:share|sell|allow|permit|auto-?renew|renew|include|train|collect|store)|do\s+not\s+(?:share|sell|allow|permit|train|collect|store)|no\s+(?:third[- ]?party|auto-?renewal|automatic\s+renewal|warranty|liability|indemnification)|without\s+prior\s+written\s+consent|not\s+automatically\s+renew)\b/.test(low)) {
    return 'prohibited';
  }
  if (/\b(shall|must|is\s+required|are\s+required|agrees?\s+to|commits?\s+to|will\s+automatically\s+renew|automatically\s+renews?|guaranteed?|obligat(ed|ion)|requires?\s+at\s+least)\b/.test(low)) {
    return 'mandatory';
  }
  if (/\b(may\b|optional|at\s+(?:its|their|our)\s+(?:sole\s+)?discretion|permitted\s+to|reserves?\s+the\s+right|can\s+(?:share|transfer|use|disclose|opt))\b/.test(low)) {
    return 'permissive';
  }
  return 'neutral';
}

export function formatDurationCompact(days: number): string {
  if (days < 1 / 1440) return `${Math.round(days * 86_400_000)} ms`;
  if (days < 1 / 24) {
    const secs = days * 86_400;
    if (secs < 120) return `${Number(secs.toFixed(1))} seconds`;
    return `${Math.round(days * 1_440)} minutes`;
  }
  if (days < 2) return `${Math.round(days * 24)} hours`;
  if (days % 365 === 0 && days >= 365) {
    const yrs = days / 365;
    return `${yrs} year${yrs === 1 ? '' : 's'}`;
  }
  if (days % 30 === 0 && days >= 60) {
    const mos = days / 30;
    return `${mos} months`;
  }
  return `${Math.round(days)} days`;
}
