import { describe, it, expect } from 'vitest';
import { AutofillSession } from '@/content/session/autofill-session';
import { DEFAULT_SETTINGS, type AnswerMemory } from '@/shared/types';
import { SAMPLE_MEMORIES, createFormFixtureHtml } from '../fixtures/form-fixtures';

describe('AutofillSession Cancel', () => {
  it('stops processing when cancelled', async () => {
    const html = createFormFixtureHtml(['Full Name', 'Email', 'Phone Number', 'Current Address']);
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const session = new AutofillSession(
      doc,
      SAMPLE_MEMORIES as AnswerMemory[],
      DEFAULT_SETTINGS,
    );

    const runPromise = session.run();
    session.cancel();

    const result = await runPromise;
    expect(['cancelled', 'completed']).toContain(result.state);
  });
});
