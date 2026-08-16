import { QUESTION_FRAMING_WORDS } from '@/shared/constants';
import { normalizeWhitespace } from '@/shared/utils';

const PUNCTUATION_REGEX = /[?!.,;:'"()[\]{}]/g;

export function unicodeNormalize(text: string): string {
  return text.normalize('NFKC');
}

export function normalizePunctuation(text: string): string {
  return text.replace(PUNCTUATION_REGEX, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeQuestionFraming(text: string): string {
  let result = text.toLowerCase();
  result = result.replace(
    /^(what is|what are|what was|what were|please enter|please provide|enter your|provide your|select your|choose your)\s+/i,
    '',
  );
  result = result.replace(/^(your|the|a|an)\s+/i, '');
  result = result.replace(/\?$/, '');
  result = result.replace(/\s+(please|required)\.?$/i, '');
  return result.trim();
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s\-_/]+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length > 0);
}

export function stemToken(token: string): string {
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (
    token.endsWith('s') &&
    token.length > 4 &&
    !token.endsWith('ss') &&
    !token.endsWith('us') &&
    !token.endsWith('is')
  ) {
    return token.slice(0, -1);
  }
  return token;
}

export function stemTokens(tokens: string[]): string[] {
  return tokens.map(stemToken);
}

export function extractMeaningfulTokens(tokens: string[]): string[] {
  return tokens.filter((t) => !QUESTION_FRAMING_WORDS.has(t));
}

export interface NormalizedQuestion {
  raw: string;
  normalized: string;
  tokens: string[];
  meaningfulTokens: string[];
  stemmedTokens: string[];
}

export function normalizeQuestion(rawText: string): NormalizedQuestion {
  const raw = normalizeWhitespace(rawText);
  let normalized = unicodeNormalize(raw);
  normalized = normalized.toLowerCase();
  normalized = normalizeWhitespace(normalized);
  normalized = normalizePunctuation(normalized);
  normalized = normalizeQuestionFraming(normalized);
  normalized = normalizeWhitespace(normalized);

  const tokens = tokenize(normalized);
  const stemmedTokens = stemTokens(tokens);
  const meaningfulTokens = extractMeaningfulTokens(stemmedTokens);

  return {
    raw,
    normalized,
    tokens,
    meaningfulTokens,
    stemmedTokens,
  };
}

export function normalizeForComparison(text: string): string {
  return normalizeQuestion(text).normalized;
}

export function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 1;
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = [...setA].filter((x) => setB.has(x)).length;
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i++) matrix[i]![0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0]![j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,
        matrix[i]![j - 1]! + 1,
        matrix[i - 1]![j - 1]! + cost,
      );
    }
  }

  return matrix[a.length]![b.length]!;
}

export function lexicalSimilarity(a: string, b: string): number {
  const normA = normalizeQuestion(a);
  const normB = normalizeQuestion(b);

  if (normA.normalized === normB.normalized) return 1;

  const jaccard = jaccardSimilarity(normA.meaningfulTokens, normB.meaningfulTokens);
  const maxLen = Math.max(normA.normalized.length, normB.normalized.length);
  const editDist = levenshteinDistance(normA.normalized, normB.normalized);
  const editSim = maxLen === 0 ? 1 : 1 - editDist / maxLen;

  const base = jaccard * 0.6 + editSim * 0.4;

  const sharedConceptTokens = ['city', 'reside', 'residence', 'live', 'address', 'email', 'phone'];
  const conceptOverlap = normA.meaningfulTokens.some((t) =>
    sharedConceptTokens.includes(t) && normB.meaningfulTokens.some((u) => sharedConceptTokens.includes(u)),
  );

  return conceptOverlap ? Math.max(base, 0.25) : base;
}
