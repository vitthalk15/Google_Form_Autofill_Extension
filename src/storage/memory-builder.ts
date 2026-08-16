import type { AddToMemoryCandidate, AnswerMemory, ParsedQuestion, QuestionType } from '@/shared/types';
import { deriveCanonicalKeyFromDisplayKey, deriveDisplayKey } from '@/nlp/display-key';
import { understandQuestion } from '@/nlp/question-understanding';
import { generateId } from '@/shared/utils';

export interface MemorySaveInput {
  displayKey: string;
  value: string | string[];
  originalQuestion: string;
  suggestedDisplayKey: string;
  canonicalKey?: string;
  questionType?: QuestionType;
  options?: string[];
  sectionTitle?: string;
  entity?: string;
  intent?: string;
  qualifiers?: string[];
  aliases?: string[];
}

export function buildAddToMemoryCandidate(question: ParsedQuestion): AddToMemoryCandidate {
  const understanding = understandQuestion(question.rawText, {
    sectionTitle: question.sectionTitle,
    description: question.description,
  });

  const displayKey = deriveDisplayKey(question.rawText, understanding, {
    sectionTitle: question.sectionTitle,
  });

  const aliases = new Set<string>();
  if (question.rawText !== displayKey) aliases.add(question.rawText);
  if (understanding.normalizedText !== displayKey.toLowerCase()) {
    aliases.add(understanding.normalizedText);
  }

  return {
    questionId: question.id,
    questionText: question.rawText,
    displayKey,
    suggestedDisplayKey: displayKey,
    canonicalKey:
      understanding.canonicalKey ??
      deriveCanonicalKeyFromDisplayKey(displayKey),
    originalQuestion: question.rawText,
    questionType: question.type,
    options: question.options,
    sectionTitle: question.sectionTitle,
    entity: understanding.entity,
    intent: understanding.intent,
    qualifiers: understanding.qualifiers,
    aliases: [...aliases],
  };
}

export function buildMemoryFromSaveInput(input: MemorySaveInput): Omit<
  AnswerMemory,
  'id' | 'createdAt' | 'updatedAt' | 'usageCount'
> {
  const understanding = understandQuestion(input.originalQuestion, {
    sectionTitle: input.sectionTitle,
  });

  const canonicalKey = deriveCanonicalKeyFromDisplayKey(
    input.displayKey,
    input.canonicalKey ?? understanding.canonicalKey,
  );

  const aliases = new Set(input.aliases ?? []);
  if (input.originalQuestion !== input.displayKey) aliases.add(input.originalQuestion);
  if (input.suggestedDisplayKey !== input.displayKey) aliases.add(input.suggestedDisplayKey);

  return {
    displayKey: input.displayKey,
    canonicalKey,
    value: input.value,
    originalQuestion: input.originalQuestion,
    aliases: [...aliases].filter((a) => a !== input.displayKey),
    entity: input.entity ?? understanding.entity,
    intent: input.intent ?? understanding.intent,
    qualifiers: input.qualifiers ?? understanding.qualifiers,
    questionType: input.questionType,
    options: input.options,
    confidence: 1,
    userApproved: true,
  };
}

export function mergeMemoryUpdate(
  existing: AnswerMemory,
  incoming: Omit<AnswerMemory, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>,
): AnswerMemory {
  const aliases = new Set([...existing.aliases, ...incoming.aliases, incoming.originalQuestion]);
  aliases.delete(incoming.displayKey ?? incoming.originalQuestion);

  return {
    ...existing,
    displayKey: incoming.displayKey ?? existing.displayKey,
    value: incoming.value,
    originalQuestion: incoming.originalQuestion,
    aliases: [...aliases],
    entity: incoming.entity ?? existing.entity,
    intent: incoming.intent ?? existing.intent,
    qualifiers: incoming.qualifiers ?? existing.qualifiers,
    questionType: incoming.questionType ?? existing.questionType,
    options: incoming.options ?? existing.options,
    userApproved: true,
    updatedAt: Date.now(),
  };
}

export function createMemoryId(): string {
  return generateId();
}
