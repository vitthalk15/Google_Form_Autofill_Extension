import type { ParsedQuestion, QuestionType } from '@/shared/types';
import { normalizeForComparison } from '@/nlp/normalizer';
import { understandQuestion } from '@/nlp/question-understanding';

export interface FormParser {
  canParse(document: Document): boolean;
  parse(document: Document): ParsedQuestion[];
}

const SELECTORS = {
  formContainer: 'form',
  questionList: '[role="listitem"]',
  questionTitle: '[role="heading"]',
  questionDescription: '.M7eMe, .freebirdFormviewerComponentsQuestionBaseDescription',
  shortTextInput: 'input[type="text"]',
  paragraphInput: 'textarea',
  radioGroup: '[role="radiogroup"]',
  radioOption: '[role="radio"]',
  checkboxGroup: '[role="group"]',
  checkboxOption: '[role="checkbox"]',
  listbox: '[role="listbox"]',
  listboxOption: '[role="option"]',
  dateInput: 'input[type="date"]',
  sectionTitle: '.M7eMe, .freebirdFormviewerComponentsQuestionBaseTitle',
};

function detectQuestionType(container: Element): QuestionType {
  if (container.querySelector(SELECTORS.paragraphInput)) return 'paragraph';
  if (container.querySelector(SELECTORS.radioGroup)) return 'multiple_choice';
  if (container.querySelector(SELECTORS.listbox)) return 'dropdown';
  if (container.querySelector(SELECTORS.dateInput)) return 'date';
  if (container.querySelector(SELECTORS.checkboxOption)) return 'checkbox';
  if (container.querySelector(SELECTORS.shortTextInput)) return 'short_text';
  return 'unknown';
}

function extractOptions(container: Element, type: QuestionType): string[] | undefined {
  if (type === 'multiple_choice') {
    const radios = container.querySelectorAll(SELECTORS.radioOption);
    return [...radios]
      .map((el) => el.getAttribute('aria-label') || el.textContent?.trim() || '')
      .filter(Boolean);
  }
  if (type === 'checkbox') {
    const boxes = container.querySelectorAll(SELECTORS.checkboxOption);
    return [...boxes]
      .map((el) => el.getAttribute('aria-label') || el.textContent?.trim() || '')
      .filter(Boolean);
  }
  if (type === 'dropdown') {
    const options = container.querySelectorAll(SELECTORS.listboxOption);
    return [...options]
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);
  }
  return undefined;
}

function extractQuestionText(container: Element): string {
  const heading = container.querySelector(SELECTORS.questionTitle);
  if (heading?.textContent) return heading.textContent.trim();

  const label = container.querySelector('label, span');
  return label?.textContent?.trim() ?? '';
}

function extractDescription(container: Element): string | undefined {
  const desc = container.querySelector(SELECTORS.questionDescription);
  return desc?.textContent?.trim() || undefined;
}

function isRequired(container: Element): boolean {
  return container.textContent?.includes('*') ?? false;
}

export class GoogleFormsParser implements FormParser {
  canParse(document: Document): boolean {
    const href = document.location?.href ?? '';
    if (href.includes('docs.google.com/forms')) return true;
    return document.querySelector('form [role="listitem"]') !== null;
  }

  parse(document: Document): ParsedQuestion[] {
    const questions: ParsedQuestion[] = [];
    const items = document.querySelectorAll(SELECTORS.questionList);
    let currentSection = '';

    items.forEach((item, index) => {
      const text = extractQuestionText(item);
      if (!text) return;

      const type = detectQuestionType(item);
      if (type === 'unknown' && !item.querySelector('input, textarea, [role="radio"], [role="checkbox"]')) {
        currentSection = text;
        return;
      }

      const understanding = understandQuestion(text, { sectionTitle: currentSection });
      const options = extractOptions(item, type);

      questions.push({
        id: `q_${index}_${normalizeForComparison(text).slice(0, 20).replace(/\s/g, '_')}`,
        rawText: text,
        normalizedText: understanding.normalizedText,
        description: extractDescription(item),
        sectionTitle: currentSection || undefined,
        type,
        required: isRequired(item),
        options,
        canonicalCandidates: understanding.canonicalCandidates,
        element: item as HTMLElement,
        containerElement: item as HTMLElement,
      });
    });

    return questions;
  }
}

export function parseFormFromFixture(html: string): ParsedQuestion[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return new GoogleFormsParser().parse(doc);
}

export { SELECTORS };
