import type { NormalizedQuestion } from './normalizer';
import { normalizeQuestion } from './normalizer';

interface CanonicalPattern {
  key: string;
  requiredTokens: string[];
  anyOfTokens?: string[];
  excludedQualifiers?: string[];
  requiredQualifiers?: string[];
  priority: number;
}

const CANONICAL_PATTERNS: CanonicalPattern[] = [
  { key: 'full_name', requiredTokens: ['full', 'name'], priority: 10 },
  { key: 'full_name', requiredTokens: ['complete', 'name'], priority: 10 },
  { key: 'full_name', requiredTokens: ['name'], anyOfTokens: ['applicant', 'candidate'], priority: 8 },
  { key: 'first_name', requiredTokens: ['first', 'name'], priority: 10 },
  { key: 'last_name', requiredTokens: ['last', 'name'], priority: 10 },
  { key: 'email', requiredTokens: ['email'], priority: 10 },
  { key: 'email', requiredTokens: ['mail'], anyOfTokens: ['email'], priority: 8 },
  { key: 'personal_email', requiredTokens: ['personal', 'email'], priority: 12 },
  { key: 'work_email', requiredTokens: ['work', 'email'], priority: 12 },
  { key: 'phone', requiredTokens: ['phone'], priority: 10 },
  { key: 'phone', requiredTokens: ['mobile'], priority: 9 },
  { key: 'phone', requiredTokens: ['contact', 'number'], priority: 8 },
  { key: 'current_address', requiredTokens: ['address'], requiredQualifiers: ['current', 'present', 'residential'], priority: 12 },
  { key: 'permanent_address', requiredTokens: ['address'], requiredQualifiers: ['permanent'], priority: 12 },
  { key: 'current_address', requiredTokens: ['current', 'address'], priority: 12 },
  { key: 'permanent_address', requiredTokens: ['permanent', 'address'], priority: 12 },
  { key: 'city', requiredTokens: ['city'], priority: 10 },
  { key: 'city', requiredTokens: ['live'], anyOfTokens: ['city', 'reside'], priority: 8 },
  { key: 'state', requiredTokens: ['state'], priority: 10 },
  { key: 'country', requiredTokens: ['country'], priority: 10 },
  { key: 'pincode', requiredTokens: ['pincode'], priority: 10 },
  { key: 'pincode', requiredTokens: ['zip'], priority: 9 },
  { key: 'date_of_birth', requiredTokens: ['date', 'birth'], priority: 10 },
  { key: 'date_of_birth', requiredTokens: ['dob'], priority: 10 },
  { key: 'age', requiredTokens: ['age'], priority: 10 },
  { key: 'gender', requiredTokens: ['gender'], priority: 10 },
  { key: 'college', requiredTokens: ['college'], priority: 10 },
  { key: 'university', requiredTokens: ['university'], priority: 10 },
  { key: 'degree', requiredTokens: ['degree'], priority: 10 },
  { key: 'branch', requiredTokens: ['branch'], priority: 10 },
  { key: 'graduation_year', requiredTokens: ['graduation', 'year'], priority: 10 },
  { key: 'company', requiredTokens: ['company'], requiredQualifiers: ['current', 'present'], priority: 12 },
  { key: 'previous_company', requiredTokens: ['company'], requiredQualifiers: ['previous', 'former'], priority: 12 },
  { key: 'job_title', requiredTokens: ['job', 'title'], priority: 10 },
  { key: 'job_title', requiredTokens: ['designation'], priority: 9 },
  { key: 'experience', requiredTokens: ['experience'], priority: 10 },
  { key: 'salary', requiredTokens: ['salary'], priority: 10 },
  { key: 'github', requiredTokens: ['github'], priority: 10 },
  { key: 'linkedin', requiredTokens: ['linkedin'], priority: 10 },
  { key: 'portfolio', requiredTokens: ['portfolio'], priority: 10 },
  { key: 'full_name', requiredTokens: ['name'], excludedQualifiers: ['company', 'college', 'course', 'parent'], priority: 5 },
];

function hasAllTokens(tokens: string[], required: string[]): boolean {
  return required.every((r) => tokens.includes(r));
}

function hasAnyToken(tokens: string[], options?: string[]): boolean {
  if (!options || options.length === 0) return true;
  return options.some((o) => tokens.includes(o));
}

function matchesPattern(
  tokens: string[],
  qualifiers: string[],
  pattern: CanonicalPattern,
): boolean {
  if (!hasAllTokens(tokens, pattern.requiredTokens)) return false;
  if (!hasAnyToken(tokens, pattern.anyOfTokens)) return false;
  if (pattern.requiredQualifiers?.length) {
    const hasRequiredQualifier = pattern.requiredQualifiers.some((q) => qualifiers.includes(q));
    if (!hasRequiredQualifier) return false;
  }
  if (pattern.excludedQualifiers?.some((q) => qualifiers.includes(q))) return false;
  return true;
}

export function detectCanonicalKey(
  normalized: NormalizedQuestion,
  qualifiers: string[],
  entity?: string,
  context?: { sectionTitle?: string },
): string | undefined {
  const sectionTokens = context?.sectionTitle
    ? normalizeQuestion(context.sectionTitle).meaningfulTokens
    : [];

  const allTokens = [...normalized.meaningfulTokens, ...sectionTokens];
  const matches = CANONICAL_PATTERNS.filter((p) =>
    matchesPattern(allTokens, qualifiers, p),
  ).sort((a, b) => b.priority - a.priority);

  if (matches.length === 0) {
    if (entity === 'address' && qualifiers.includes('current')) return 'current_address';
    if (entity === 'address' && qualifiers.includes('permanent')) return 'permanent_address';
    if (entity === 'email' && qualifiers.includes('personal')) return 'personal_email';
    if (entity === 'email' && qualifiers.includes('work')) return 'work_email';
    return undefined;
  }

  return matches[0]!.key;
}

export function getCanonicalCandidates(
  normalized: NormalizedQuestion,
  qualifiers: string[],
  entity?: string,
): string[] {
  const matches = CANONICAL_PATTERNS.filter((p) =>
    matchesPattern(normalized.meaningfulTokens, qualifiers, p),
  )
    .sort((a, b) => b.priority - a.priority)
    .map((p) => p.key);

  if (entity === 'address') {
    if (qualifiers.includes('current')) matches.unshift('current_address');
    if (qualifiers.includes('permanent')) matches.unshift('permanent_address');
  }

  return [...new Set(matches)];
}

export { CANONICAL_PATTERNS };
