import type { QuestionUnderstanding } from '@/shared/types';
import { understandQuestion } from './question-understanding';

const CANONICAL_DISPLAY_NAMES: Record<string, string> = {
  full_name: 'Full Name',
  first_name: 'First Name',
  last_name: 'Last Name',
  email: 'Email',
  personal_email: 'Personal Email',
  work_email: 'Work Email',
  phone: 'Phone Number',
  current_address: 'Current Address',
  permanent_address: 'Permanent Address',
  city: 'City',
  state: 'State',
  country: 'Country',
  pincode: 'Pincode',
  date_of_birth: 'Date of Birth',
  age: 'Age',
  gender: 'Gender',
  college: 'College',
  university: 'University',
  degree: 'Degree',
  branch: 'Branch',
  graduation_year: 'Graduation Year',
  company: 'Current Company',
  previous_company: 'Previous Company',
  job_title: 'Job Title',
  experience: 'Experience',
  salary: 'Salary',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  portfolio: 'Portfolio',
};

const TOKEN_DISPLAY_OVERRIDES: Record<string, string> = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  dob: 'DOB',
  pincode: 'Pincode',
};

function titleCaseToken(token: string): string {
  if (TOKEN_DISPLAY_OVERRIDES[token]) return TOKEN_DISPLAY_OVERRIDES[token];
  if (token.length <= 3 && token !== 'dob') return token.toUpperCase();
  return token.charAt(0).toUpperCase() + token.slice(1);
}

export function deriveDisplayKey(
  rawQuestion: string,
  understanding?: QuestionUnderstanding,
  context?: { sectionTitle?: string },
): string {
  const u = understanding ?? understandQuestion(rawQuestion, context);

  if (u.canonicalKey && CANONICAL_DISPLAY_NAMES[u.canonicalKey]) {
    return CANONICAL_DISPLAY_NAMES[u.canonicalKey]!;
  }

  const framingWords = new Set(['what', 'is', 'are', 'your', 'please', 'enter', 'provide', 'the', 'a', 'an', 'was', 'were']);
  const meaningful = u.tokens.filter((t) => !framingWords.has(t));

  if (meaningful.length > 0) {
    return meaningful.map(titleCaseToken).join(' ').trim();
  }

  const cleaned = rawQuestion
    .replace(/^(what is|what are|please enter|please provide|enter your|provide your)\s+/i, '')
    .replace(/\?$/, '')
    .trim();

  return cleaned || rawQuestion.trim();
}

export function deriveCanonicalKeyFromDisplayKey(
  displayKey: string,
  fallbackCanonicalKey?: string,
): string {
  const understanding = understandQuestion(displayKey);
  if (understanding.canonicalKey) return understanding.canonicalKey;

  const normalizedEntry = Object.entries(CANONICAL_DISPLAY_NAMES).find(
    ([, label]) => label.toLowerCase() === displayKey.toLowerCase(),
  );
  if (normalizedEntry) return normalizedEntry[0];

  if (fallbackCanonicalKey) return fallbackCanonicalKey;

  return displayKey
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export { CANONICAL_DISPLAY_NAMES };
