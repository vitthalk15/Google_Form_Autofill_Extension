import type { FillResult, ParsedQuestion, VerificationResult } from '@/shared/types';

export interface FieldFiller {
  canHandle(question: ParsedQuestion): boolean;
  fill(question: ParsedQuestion, answer: string | string[]): Promise<FillResult>;
  verify(question: ParsedQuestion, answer: string | string[]): Promise<VerificationResult>;
}

function dispatchInputEvents(element: HTMLElement): void {
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

export class TextFieldFiller implements FieldFiller {
  canHandle(question: ParsedQuestion): boolean {
    return question.type === 'short_text' || question.type === 'paragraph';
  }

  async fill(question: ParsedQuestion, answer: string | string[]): Promise<FillResult> {
    const value = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    if (!container) {
      return { success: false, questionId: question.id, error: 'No container element' };
    }

    const input =
      container.querySelector<HTMLInputElement>('input[type="text"]') ??
      container.querySelector<HTMLTextAreaElement>('textarea');

    if (!input) {
      return { success: false, questionId: question.id, error: 'Text input not found' };
    }

    input.focus();
    input.value = value;
    dispatchInputEvents(input);

    return { success: true, questionId: question.id };
  }

  async verify(question: ParsedQuestion, answer: string | string[]): Promise<VerificationResult> {
    const expected = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    const input =
      container?.querySelector<HTMLInputElement>('input[type="text"]') ??
      container?.querySelector<HTMLTextAreaElement>('textarea');
    const actual = input?.value ?? '';

    return {
      verified: actual.trim() === expected.trim(),
      questionId: question.id,
      expected,
      actual,
    };
  }
}

export class ChoiceFieldFiller implements FieldFiller {
  canHandle(question: ParsedQuestion): boolean {
    return question.type === 'multiple_choice' || question.type === 'dropdown';
  }

  async fill(question: ParsedQuestion, answer: string | string[]): Promise<FillResult> {
    const value = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    if (!container) {
      return { success: false, questionId: question.id, error: 'No container element' };
    }

    if (question.type === 'multiple_choice') {
      const radios = container.querySelectorAll('[role="radio"]');
      for (const radio of radios) {
        const label = radio.getAttribute('aria-label') || radio.textContent?.trim() || '';
        if (label.toLowerCase() === value.toLowerCase()) {
          (radio as HTMLElement).click();
          return { success: true, questionId: question.id };
        }
      }
      return { success: false, questionId: question.id, error: `Option "${value}" not found` };
    }

    const listbox = container.querySelector('[role="listbox"]') as HTMLElement | null;
    if (listbox) {
      listbox.click();
      await new Promise((r) => setTimeout(r, 100));
      const options = document.querySelectorAll('[role="option"]');
      for (const opt of options) {
        if (opt.textContent?.trim().toLowerCase() === value.toLowerCase()) {
          (opt as HTMLElement).click();
          return { success: true, questionId: question.id };
        }
      }
    }

    return { success: false, questionId: question.id, error: 'Dropdown option not found' };
  }

  async verify(question: ParsedQuestion, answer: string | string[]): Promise<VerificationResult> {
    const expected = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    const selected = container?.querySelector('[role="radio"][aria-checked="true"]');
    const actual = selected?.getAttribute('aria-label') || selected?.textContent?.trim() || '';

    return {
      verified: actual.toLowerCase() === expected.toLowerCase(),
      questionId: question.id,
      expected,
      actual,
    };
  }
}

export class CheckboxFieldFiller implements FieldFiller {
  canHandle(question: ParsedQuestion): boolean {
    return question.type === 'checkbox';
  }

  async fill(question: ParsedQuestion, answer: string | string[]): Promise<FillResult> {
    const values = Array.isArray(answer) ? answer : [answer];
    const container = question.containerElement;
    if (!container) {
      return { success: false, questionId: question.id, error: 'No container element' };
    }

    const checkboxes = container.querySelectorAll('[role="checkbox"]');
    let filled = 0;

    for (const val of values) {
      for (const box of checkboxes) {
        const label = box.getAttribute('aria-label') || box.textContent?.trim() || '';
        if (label.toLowerCase() === val.toLowerCase()) {
          if (box.getAttribute('aria-checked') !== 'true') {
            (box as HTMLElement).click();
          }
          filled++;
          break;
        }
      }
    }

    if (filled === 0) {
      return { success: false, questionId: question.id, error: 'No checkbox options matched' };
    }

    return { success: true, questionId: question.id };
  }

  async verify(question: ParsedQuestion, answer: string | string[]): Promise<VerificationResult> {
    const expected = Array.isArray(answer) ? answer : [answer];
    const container = question.containerElement;
    const checked = container?.querySelectorAll('[role="checkbox"][aria-checked="true"]') ?? [];
    const actual = [...checked].map(
      (el) => el.getAttribute('aria-label') || el.textContent?.trim() || '',
    );

    const verified =
      expected.length === actual.length &&
      expected.every((e) => actual.some((a) => a.toLowerCase() === e.toLowerCase()));

    return { verified, questionId: question.id, expected, actual };
  }
}

export class DateFieldFiller implements FieldFiller {
  canHandle(question: ParsedQuestion): boolean {
    return question.type === 'date';
  }

  async fill(question: ParsedQuestion, answer: string | string[]): Promise<FillResult> {
    const value = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    const input = container?.querySelector<HTMLInputElement>('input[type="date"]');

    if (!input) {
      return { success: false, questionId: question.id, error: 'Date input not found' };
    }

    input.value = value;
    dispatchInputEvents(input);
    return { success: true, questionId: question.id };
  }

  async verify(question: ParsedQuestion, answer: string | string[]): Promise<VerificationResult> {
    const expected = Array.isArray(answer) ? answer[0] ?? '' : answer;
    const container = question.containerElement;
    const input = container?.querySelector<HTMLInputElement>('input[type="date"]');
    const actual = input?.value ?? '';

    return {
      verified: actual === expected,
      questionId: question.id,
      expected,
      actual,
    };
  }
}

export const FIELD_FILLERS: FieldFiller[] = [
  new TextFieldFiller(),
  new ChoiceFieldFiller(),
  new CheckboxFieldFiller(),
  new DateFieldFiller(),
];

export function getFillerForQuestion(question: ParsedQuestion): FieldFiller | undefined {
  return FIELD_FILLERS.find((f) => f.canHandle(question));
}
