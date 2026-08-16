import { QUALIFIERS } from '@/shared/constants';
import type { NormalizedQuestion } from './normalizer';

const ENTITY_TOKEN_MAP: Record<string, string[]> = {
  address: ['address', 'location', 'reside', 'residence', 'residential'],
  email: ['email', 'mail'],
  phone: ['phone', 'mobile', 'contact'],
  education: ['college', 'university', 'school', 'degree', 'qualification', 'graduate', 'education'],
  employment: ['company', 'employer', 'organization', 'organisation', 'workplace', 'job'],
  identity: ['name', 'gender', 'birth', 'dob'],
  social: ['github', 'linkedin', 'portfolio', 'website'],
};

export function extractEntity(tokens: string[], _qualifiers: string[]): string | undefined {
  for (const [entity, entityTokens] of Object.entries(ENTITY_TOKEN_MAP)) {
    if (tokens.some((t) => entityTokens.includes(t))) {
      return entity;
    }
  }
  return undefined;
}

export function extractQualifiers(
  normalized: NormalizedQuestion,
  sectionTokens?: string[],
): string[] {
  const allTokens = [...normalized.tokens, ...(sectionTokens ?? [])];
  return QUALIFIERS.filter((q) => allTokens.includes(q));
}
