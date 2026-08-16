import { describe, it, expect } from 'vitest';
import { parseFormFromFixture } from '@/content/parser/google-forms-parser';
import {
  createFormFixtureHtml,
  createMultipleChoiceFixture,
  createCheckboxFixture,
  FORM_FIXTURE_QUESTIONS,
} from '../fixtures/form-fixtures';

describe('Google Forms Parser', () => {
  it('parses text questions from fixture', () => {
    const html = createFormFixtureHtml(['Full Name', 'Email', 'Phone Number']);
    const questions = parseFormFromFixture(html);

    expect(questions).toHaveLength(3);
    expect(questions[0]!.rawText).toBe('Full Name');
    expect(questions[0]!.type).toBe('short_text');
  });

  it('parses multiple choice fixture', () => {
    const html = createMultipleChoiceFixture('Gender', ['Male', 'Female', 'Other']);
    const questions = parseFormFromFixture(html);

    expect(questions).toHaveLength(1);
    expect(questions[0]!.type).toBe('multiple_choice');
    expect(questions[0]!.options).toEqual(['Male', 'Female', 'Other']);
  });

  it('parses checkbox fixture', () => {
    const html = createCheckboxFixture('Skills', ['JavaScript', 'TypeScript', 'Python']);
    const questions = parseFormFromFixture(html);

    expect(questions).toHaveLength(1);
    expect(questions[0]!.type).toBe('checkbox');
    expect(questions[0]!.options).toHaveLength(3);
  });

  it('parses comprehensive fixture set', () => {
    const html = createFormFixtureHtml(FORM_FIXTURE_QUESTIONS.slice(0, 10));
    const questions = parseFormFromFixture(html);
    expect(questions.length).toBe(10);
  });
});
