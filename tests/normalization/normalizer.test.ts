import { describe, it, expect } from 'vitest';
import { normalizeQuestion, normalizeForComparison, lexicalSimilarity } from '@/nlp/normalizer';

describe('Normalization', () => {
  it('normalizes full name variants similarly', () => {
    const variants = ['Full Name', 'What is your Full Name?', 'Please enter your full name.'];
    const normalized = variants.map((v) => normalizeForComparison(v));

    expect(normalized[0]).toBe('full name');
    expect(normalized[1]).toBe('full name');
    expect(normalized[2]).toBe('full name');
  });

  it('preserves meaningful tokens after normalization', () => {
    const result = normalizeQuestion('What is your current residential address?');
    expect(result.meaningfulTokens).toContain('current');
    expect(result.meaningfulTokens).toContain('address');
  });

  it('computes high lexical similarity for equivalent questions', () => {
    const sim = lexicalSimilarity(
      'What city do you live in?',
      'Where do you currently reside?',
    );
    expect(sim).toBeGreaterThan(0.2);
  });
});
