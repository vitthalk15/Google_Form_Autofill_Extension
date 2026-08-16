import type { QuestionUnderstanding } from '@/shared/types';
import { normalizeQuestion } from './normalizer';
import { detectCanonicalKey, getCanonicalCandidates } from './canonicalizer';
import { extractEntity } from './entity-extractor';
import { extractQualifiers } from './qualifier-extractor';
import { detectIntent } from './intent-detector';

export function understandQuestion(
  rawText: string,
  context?: { sectionTitle?: string; description?: string },
): QuestionUnderstanding {
  const normalized = normalizeQuestion(rawText);
  const sectionNorm = context?.sectionTitle ? normalizeQuestion(context.sectionTitle) : null;
  const qualifiers = extractQualifiers(normalized, sectionNorm?.meaningfulTokens);
  const entity = extractEntity(normalized.meaningfulTokens, qualifiers);
  const intent = detectIntent(normalized.meaningfulTokens, entity);
  const canonicalKey = detectCanonicalKey(normalized, qualifiers, entity, context);
  const canonicalCandidates = getCanonicalCandidates(normalized, qualifiers, entity);

  const ambiguityReasons: string[] = [];
  const isShort = normalized.meaningfulTokens.length <= 1;
  const isAmbiguousShort = isShort && normalized.meaningfulTokens.some((t) =>
    ['name', 'address', 'email', 'phone', 'number', 'company', 'title', 'date', 'id'].includes(t),
  );

  if (isAmbiguousShort) {
    ambiguityReasons.push('Short question with potentially multiple interpretations');
  }

  if (!canonicalKey && canonicalCandidates.length > 1) {
    ambiguityReasons.push('Multiple canonical key candidates');
  }

  if (context?.sectionTitle) {
    const sectionTokens = sectionNorm?.meaningfulTokens ?? [];
    if (isShort && sectionTokens.includes('education') && normalized.meaningfulTokens.includes('name')) {
      ambiguityReasons.push('Name in education section may refer to institution');
    }
  }

  return {
    normalizedText: normalized.normalized,
    tokens: normalized.tokens,
    canonicalKey,
    canonicalCandidates,
    entity,
    intent,
    qualifiers,
    isAmbiguous: ambiguityReasons.length > 0,
    ambiguityReasons,
  };
}
