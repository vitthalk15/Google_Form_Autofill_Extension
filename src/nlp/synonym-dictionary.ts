import { lexicalSimilarity, normalizeForComparison } from './normalizer';

interface SynonymGroup {
  canonical: string;
  synonyms: string[];
}

const SYNONYM_GROUPS: SynonymGroup[] = [
  { canonical: 'full_name', synonyms: ['full name', 'complete name', 'applicant name', 'candidate name'] },
  { canonical: 'email', synonyms: ['email address', 'e-mail', 'mail id'] },
  { canonical: 'phone', synonyms: ['phone number', 'mobile number', 'contact number', 'telephone'] },
  { canonical: 'current_address', synonyms: ['current residential address', 'present address', 'where do you live'] },
  { canonical: 'permanent_address', synonyms: ['permanent residential address', 'home address permanent'] },
  {
    canonical: 'city',
    synonyms: [
      'what city do you live in',
      'city of residence',
      'current city',
      'where do you currently reside',
    ],
  },
  { canonical: 'college', synonyms: ['which college did you graduate from', 'college name', 'institution'] },
  { canonical: 'company', synonyms: ['current company', 'employer', 'organization name'] },
];

export function findSynonymCanonical(text: string): string | undefined {
  const normalized = normalizeForComparison(text);
  for (const group of SYNONYM_GROUPS) {
    for (const synonym of group.synonyms) {
      if (normalizeForComparison(synonym) === normalized) return group.canonical;
      if (lexicalSimilarity(synonym, text) >= 0.85) return group.canonical;
    }
  }
  return undefined;
}

export function getSynonymSimilarity(a: string, b: string): number {
  const normA = normalizeForComparison(a);
  const normB = normalizeForComparison(b);

  for (const group of SYNONYM_GROUPS) {
    const allForms = [group.canonical, ...group.synonyms].map(normalizeForComparison);
    const aInGroup = allForms.some((f) => f === normA || lexicalSimilarity(f, normA) >= 0.85);
    const bInGroup = allForms.some((f) => f === normB || lexicalSimilarity(f, normB) >= 0.85);
    if (aInGroup && bInGroup) return 0.9;
  }

  return 0;
}

export { SYNONYM_GROUPS };
