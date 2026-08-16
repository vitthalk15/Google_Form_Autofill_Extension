import { describe, it, expect } from 'vitest';
import { AutofillSession } from '@/content/session/autofill-session';
import { DEFAULT_SETTINGS, type AnswerMemory } from '@/shared/types';
import { createFormFixtureHtml } from '../fixtures/form-fixtures';

describe('AutofillSession AddToMemoryCandidates', () => {
  it('includes unmatched questions as add-to-memory candidates', async () => {
    const html = createFormFixtureHtml(['Favorite Color', 'Full Name']);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const memories: AnswerMemory[] = [
      {
        id: 'mem_name',
        displayKey: 'Full Name',
        canonicalKey: 'full_name',
        value: 'Vitthal Kendre',
        originalQuestion: 'Full Name',
        aliases: [],
        confidence: 1,
        userApproved: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0,
      },
    ];

    const session = new AutofillSession(doc, memories, DEFAULT_SETTINGS);
    const result = await session.run();

    expect(result.addToMemoryCandidates.length).toBeGreaterThan(0);
    const colorCandidate = result.addToMemoryCandidates.find((c) =>
      c.questionText.includes('Favorite Color'),
    );
    expect(colorCandidate).toBeDefined();
    expect(colorCandidate!.displayKey).toBeTruthy();
    expect(colorCandidate!.originalQuestion).toBe('Favorite Color');
  });
});
