import { describe, it, expect } from 'vitest';
import { understandQuestion } from '@/nlp/question-understanding';

describe('Qualifiers', () => {
  it('distinguishes current address from permanent address', () => {
    const current = understandQuestion('What is your current residential address?');
    const permanent = understandQuestion('What is your permanent address?');

    expect(current.canonicalKey).toBe('current_address');
    expect(permanent.canonicalKey).toBe('permanent_address');
    expect(current.qualifiers).toContain('current');
    expect(permanent.qualifiers).toContain('permanent');
  });

  it('distinguishes current company from previous company', () => {
    const current = understandQuestion('What is your current company?');
    const previous = understandQuestion('What was your previous company?');

    expect(current.canonicalKey).toBe('company');
    expect(previous.canonicalKey).toBe('previous_company');
  });

  it('distinguishes personal email from work email', () => {
    const personal = understandQuestion('Personal Email');
    const work = understandQuestion('Work Email');

    expect(personal.canonicalKey).toBe('personal_email');
    expect(work.canonicalKey).toBe('work_email');
  });
});

describe('Short questions', () => {
  it('treats bare "Name" as ambiguous', () => {
    const result = understandQuestion('Name');
    expect(result.isAmbiguous).toBe(true);
  });

  it('resolves Name in personal information section context', () => {
    const result = understandQuestion('Name', { sectionTitle: 'Personal Information' });
    expect(result.canonicalKey).toBe('full_name');
  });
});

describe('Semantic equivalence', () => {
  it('detects full_name from applicant name variant', () => {
    const result = understandQuestion('Applicant Name');
    expect(result.canonicalKey).toBe('full_name');
  });

  it('detects college from graduation question', () => {
    const result = understandQuestion('Which college did you graduate from?');
    expect(result.canonicalKey).toBe('college');
  });
});
