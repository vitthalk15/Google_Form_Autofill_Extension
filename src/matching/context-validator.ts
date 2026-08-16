import type { AnswerMemory, ParsedQuestion, QuestionType } from '@/shared/types';

export function validateQuestionType(
  memory: AnswerMemory,
  question: ParsedQuestion,
): { compatible: boolean; score: number; error?: string } {
  const memoryType = memory.questionType;
  const questionType = question.type;

  if (!memoryType || memoryType === 'unknown') {
    return { compatible: true, score: 0.7 };
  }

  if (memoryType === questionType) {
    return { compatible: true, score: 1 };
  }

  const textTypes: QuestionType[] = ['short_text', 'paragraph'];
  if (textTypes.includes(memoryType) && textTypes.includes(questionType)) {
    return { compatible: true, score: 0.85 };
  }

  return {
    compatible: false,
    score: 0,
    error: `Type mismatch: stored ${memoryType}, form ${questionType}`,
  };
}

export function validateOptions(
  memory: AnswerMemory,
  question: ParsedQuestion,
): { compatible: boolean; score: number; error?: string } {
  if (!question.options || question.options.length === 0) {
    return { compatible: true, score: 1 };
  }

  const values = Array.isArray(memory.value) ? memory.value : [memory.value];
  const normalizedOptions = question.options.map((o) => o.toLowerCase().trim());

  for (const val of values) {
    const normalizedVal = val.toLowerCase().trim();
    const exactOption = normalizedOptions.includes(normalizedVal);
    if (!exactOption) {
      const fuzzy = normalizedOptions.find(
        (o) => o.includes(normalizedVal) || normalizedVal.includes(o),
      );
      if (!fuzzy) {
        return {
          compatible: false,
          score: 0,
          error: `Option "${val}" not found in available options`,
        };
      }
    }
  }

  return { compatible: true, score: 1 };
}

export function validateStoredValue(
  memory: AnswerMemory,
  question: ParsedQuestion,
): { valid: boolean; error?: string } {
  const value = memory.value;

  if (question.type === 'date') {
    const str = Array.isArray(value) ? value[0] : value;
    if (!str || isNaN(Date.parse(str))) {
      return { valid: false, error: 'Invalid date value' };
    }
  }

  if (question.type === 'checkbox' && !Array.isArray(value)) {
    return { valid: true };
  }

  if (
    (question.type === 'multiple_choice' || question.type === 'dropdown') &&
    Array.isArray(value)
  ) {
    return { valid: false, error: 'Single-select question requires string value' };
  }

  return { valid: true };
}

export function validateQualifiers(
  memoryQualifiers: string[] = [],
  questionQualifiers: string[] = [],
): { compatible: boolean; score: number } {
  if (memoryQualifiers.length === 0 && questionQualifiers.length === 0) {
    return { compatible: true, score: 1 };
  }

  if (memoryQualifiers.length === 0 || questionQualifiers.length === 0) {
    return { compatible: true, score: 0.6 };
  }

  const conflictingPairs: [string, string][] = [
    ['current', 'permanent'],
    ['current', 'previous'],
    ['personal', 'work'],
    ['home', 'office'],
    ['primary', 'secondary'],
  ];

  for (const [a, b] of conflictingPairs) {
    const memHasA = memoryQualifiers.includes(a);
    const memHasB = memoryQualifiers.includes(b);
    const qHasA = questionQualifiers.includes(a);
    const qHasB = questionQualifiers.includes(b);

    if ((memHasA && qHasB) || (memHasB && qHasA)) {
      return { compatible: false, score: 0 };
    }
  }

  const overlap = memoryQualifiers.filter((q) => questionQualifiers.includes(q)).length;
  const maxLen = Math.max(memoryQualifiers.length, questionQualifiers.length);
  const score = maxLen === 0 ? 1 : overlap / maxLen;

  return { compatible: score >= 0.5, score };
}
