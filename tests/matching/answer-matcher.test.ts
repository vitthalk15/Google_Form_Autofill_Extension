import { describe, it, expect } from 'vitest';
import { AnswerMatcher } from '@/matching/answer-matcher';
import { DEFAULT_SETTINGS, type AnswerMemory, type ParsedQuestion } from '@/shared/types';
import { SAMPLE_MEMORIES } from '../fixtures/form-fixtures';

const matcher = new AnswerMatcher(DEFAULT_SETTINGS);
const memories = SAMPLE_MEMORIES as AnswerMemory[];

function makeQuestion(rawText: string, overrides: Partial<ParsedQuestion> = {}): ParsedQuestion {
  return {
    id: 'test_q',
    rawText,
    normalizedText: rawText.toLowerCase(),
    type: 'short_text',
    required: false,
    ...overrides,
  };
}

describe('AnswerMatcher', () => {
  it('matches exact normalized key', () => {
    const match = matcher.matchQuestion(makeQuestion('Full Name'), memories);
    expect(match).not.toBeNull();
    expect(match!.memory.canonicalKey).toBe('full_name');
    expect(match!.matchType).toBe('exact');
    expect(match!.shouldAutoFill).toBe(true);
  });

  it('matches alias or exact for equivalent full name phrasing', () => {
    const match = matcher.matchQuestion(makeQuestion('What is your full name?'), memories);
    expect(match).not.toBeNull();
    expect(match!.memory.canonicalKey).toBe('full_name');
    expect(['exact', 'alias']).toContain(match!.matchType);
  });

  it('does NOT match current address to permanent address question', () => {
    const match = matcher.matchQuestion(makeQuestion('What is your permanent address?'), memories);
    expect(match).not.toBeNull();
    expect(match!.memory.canonicalKey).toBe('permanent_address');
    expect(match!.memory.canonicalKey).not.toBe('current_address');
  });

  it('skips ambiguous short Name without context', () => {
    const match = matcher.matchQuestion(makeQuestion('Name'), memories);
    if (match) {
      expect(match.shouldAutoFill).toBe(false);
    }
  });

  it('returns null for unknown questions with low confidence', () => {
    const match = matcher.matchQuestion(
      makeQuestion('What is your favorite programming paradigm?'),
      memories,
    );
    expect(match).toBeNull();
  });

  it('validates multiple choice options', () => {
    const match = matcher.matchAgainstMemory(
      makeQuestion('Gender', { type: 'multiple_choice', options: ['Male', 'Female', 'Other'] }),
      memories.find((m) => m.canonicalKey === 'gender')!,
    );
    expect(match!.validated).toBe(true);
    expect(match!.shouldAutoFill).toBe(true);
  });

  it('rejects option mismatch', () => {
    const genderMemory = memories.find((m) => m.canonicalKey === 'gender')!;
    const match = matcher.matchAgainstMemory(
      makeQuestion('Gender', { type: 'multiple_choice', options: ['Man', 'Woman', 'Non-binary'] }),
      genderMemory,
    );
    expect(match!.validated).toBe(false);
    expect(match!.shouldAutoFill).toBe(false);
  });

  it('handles checkbox with multiple values', () => {
    const skillsMemory = memories.find((m) => m.canonicalKey === 'skills')!;
    const match = matcher.matchAgainstMemory(
      makeQuestion('Skills', {
        type: 'checkbox',
        options: ['JavaScript', 'TypeScript', 'Python'],
      }),
      skillsMemory,
    );
    expect(match!.validated).toBe(true);
  });
});

describe('Low confidence', () => {
  it('does not auto-fill low confidence matches', () => {
    const vagueMemory: AnswerMemory = {
      id: 'mem_vague',
      canonicalKey: 'unknown_field',
      value: 'something',
      originalQuestion: 'Random unrelated question about cats',
      aliases: [],
      confidence: 1,
      userApproved: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: 0,
    };
    const match = matcher.matchAgainstMemory(
      makeQuestion('What is your favorite color?'),
      vagueMemory,
    );
    expect(match).toBeNull();
  });
});
