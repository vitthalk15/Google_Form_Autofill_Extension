import type {
  AnswerMemory,
  ExtensionSettings,
  MatchResult,
  ParsedQuestion,
  QuestionUnderstanding,
} from '@/shared/types';
import { understandQuestion } from '@/nlp/question-understanding';
import { normalizeForComparison, lexicalSimilarity } from '@/nlp/normalizer';
import { getSynonymSimilarity } from '@/nlp/synonym-dictionary';
import {
  calculateConfidence,
  createEmptySignals,
  getConfidenceTier,
  shouldAutoFill,
} from './confidence';
import {
  validateOptions,
  validateQualifiers,
  validateQuestionType,
  validateStoredValue,
} from './context-validator';

export class AnswerMatcher {
  constructor(private settings: ExtensionSettings) {}

  matchQuestion(
    question: ParsedQuestion,
    memories: AnswerMemory[],
  ): MatchResult | null {
    const understanding = understandQuestion(question.rawText, {
      sectionTitle: question.sectionTitle,
      description: question.description,
    });

    const candidates: MatchResult[] = [];

    for (const memory of memories) {
      const result = this.matchAgainstMemory(question, memory, understanding);
      if (result) candidates.push(result);
    }

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => b.confidence - a.confidence);
    return candidates[0] ?? null;
  }

  matchAgainstMemory(
    question: ParsedQuestion,
    memory: AnswerMemory,
    understanding?: QuestionUnderstanding,
  ): MatchResult | null {
    const qUnderstanding =
      understanding ??
      understandQuestion(question.rawText, {
        sectionTitle: question.sectionTitle,
        description: question.description,
      });

    const signals = createEmptySignals();
    let matchType: MatchResult['matchType'] = 'lexical';

    const normalizedQuestion = normalizeForComparison(question.rawText);
    const normalizedOriginal = normalizeForComparison(memory.originalQuestion);

    if (normalizedQuestion === normalizedOriginal) {
      signals.exactMatch = true;
      signals.lexical = 1;
      matchType = 'exact';
    } else if (memory.canonicalKey && qUnderstanding.canonicalKey === memory.canonicalKey) {
      signals.canonicalMatch = true;
      signals.lexical = Math.max(signals.lexical, 0.9);
      matchType = 'canonical';
    } else {
      for (const alias of memory.aliases) {
        if (normalizeForComparison(alias) === normalizedQuestion) {
          signals.aliasMatch = true;
          signals.lexical = Math.max(signals.lexical, 0.88);
          matchType = 'alias';
          break;
        }
      }
    }

    if (!signals.exactMatch && !signals.aliasMatch) {
      signals.lexical = Math.max(
        signals.lexical,
        lexicalSimilarity(question.rawText, memory.originalQuestion),
      );
      for (const alias of memory.aliases) {
        signals.lexical = Math.max(signals.lexical, lexicalSimilarity(question.rawText, alias));
      }
    }

    signals.semantic = getSynonymSimilarity(question.rawText, memory.originalQuestion);
    if (signals.semantic === 0) {
      for (const alias of memory.aliases) {
        signals.semantic = Math.max(signals.semantic, getSynonymSimilarity(question.rawText, alias));
      }
    }

    if (memory.entity && qUnderstanding.entity && memory.entity === qUnderstanding.entity) {
      signals.entity = 1;
    } else if (memory.entity && qUnderstanding.entity) {
      signals.entity = 0;
    } else {
      signals.entity = 0.5;
    }

    const qualifierCheck = validateQualifiers(memory.qualifiers, qUnderstanding.qualifiers);
    signals.qualifier = qualifierCheck.score;

    const typeCheck = validateQuestionType(memory, question);
    signals.typeCompatibility = typeCheck.score;

    const confidence = calculateConfidence(signals, this.settings.scoringWeights);
    const tier = getConfidenceTier(confidence, this.settings.confidenceThresholds);

    const validationErrors: string[] = [];
    if (!qualifierCheck.compatible) {
      validationErrors.push('Qualifier mismatch (e.g. current vs permanent)');
    }
    if (!typeCheck.compatible && typeCheck.error) {
      validationErrors.push(typeCheck.error);
    }

    const valueCheck = validateStoredValue(memory, question);
    if (!valueCheck.valid && valueCheck.error) {
      validationErrors.push(valueCheck.error);
    }

    const optionCheck = validateOptions(memory, question);
    if (!optionCheck.compatible && optionCheck.error) {
      validationErrors.push(optionCheck.error);
    }

    const validated = validationErrors.length === 0;
    const autoFill = shouldAutoFill(tier, validated, qUnderstanding.isAmbiguous);

    if (confidence < this.settings.confidenceThresholds.medium) {
      return null;
    }

    return {
      memory,
      confidence,
      tier,
      matchType,
      signals,
      validated,
      validationErrors,
      shouldAutoFill: autoFill,
    };
  }
}

export interface SemanticMatcher {
  findCandidates(question: ParsedQuestion, memories: AnswerMemory[]): Promise<MatchResult[]>;
}

export class LocalSemanticMatcher implements SemanticMatcher {
  constructor(private matcher: AnswerMatcher) {}

  async findCandidates(
    question: ParsedQuestion,
    memories: AnswerMemory[],
  ): Promise<MatchResult[]> {
    const results: MatchResult[] = [];
    for (const memory of memories) {
      const match = this.matcher.matchAgainstMemory(question, memory);
      if (match && match.confidence >= 0.55) {
        results.push(match);
      }
    }
    return results.sort((a, b) => b.confidence - a.confidence);
  }
}
