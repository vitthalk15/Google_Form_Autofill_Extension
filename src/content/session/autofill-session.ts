import type {
  AddToMemoryCandidate,
  AnswerMemory,
  AutofillFieldResult,
  AutofillSessionResult,
  AutofillSessionState,
  ExtensionSettings,
  FillQuestionResult,
  ParsedQuestion,
  ReviewCandidate,
} from '@/shared/types';
import { generateId, debugLog } from '@/shared/utils';
import { AnswerMatcher } from '@/matching/answer-matcher';
import { GoogleFormsParser } from '@/content/parser/google-forms-parser';
import { getFillerForQuestion } from '@/content/filler/field-filler';
import { buildAddToMemoryCandidate } from '@/storage/memory-builder';

export type ProgressCallback = (state: AutofillSessionState, progress: number, message?: string) => void;

export class AutofillSession {
  readonly sessionId: string;
  private state: AutofillSessionState = 'idle';
  private cancelled = false;
  private observer: MutationObserver | null = null;
  private parsedQuestions: ParsedQuestion[] = [];

  constructor(
    private document: Document,
    private memories: AnswerMemory[],
    private settings: ExtensionSettings,
    private onProgress?: ProgressCallback,
  ) {
    this.sessionId = generateId('session');
  }

  getState(): AutofillSessionState {
    return this.state;
  }

  cancel(): void {
    this.cancelled = true;
    this.cleanup();
    this.state = 'cancelled';
  }

  private cleanup(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  clearParsedQuestions(): void {
    this.parsedQuestions = [];
  }

  getParsedQuestions(): ParsedQuestion[] {
    return [...this.parsedQuestions];
  }

  getQuestionById(questionId: string): ParsedQuestion | undefined {
    return this.parsedQuestions.find((q) => q.id === questionId);
  }

  addMemoryToSession(memory: AnswerMemory): void {
    const existing = this.memories.findIndex(
      (m) => m.id === memory.id || m.canonicalKey === memory.canonicalKey,
    );
    if (existing >= 0) {
      this.memories[existing] = memory;
    } else {
      this.memories.push(memory);
    }
  }

  async fillQuestion(questionId: string, value: string | string[]): Promise<FillQuestionResult> {
    const question = this.getQuestionById(questionId);
    if (!question) {
      return { questionId, success: false, verified: false, error: 'Question not found in session' };
    }

    const filler = getFillerForQuestion(question);
    if (!filler) {
      return {
        questionId,
        success: false,
        verified: false,
        error: `Unsupported question type: ${question.type}`,
      };
    }

    const fillResult = await filler.fill(question, value);
    if (!fillResult.success) {
      return { questionId, success: false, verified: false, error: fillResult.error };
    }

    const verification = await filler.verify(question, value);
    return {
      questionId,
      success: true,
      verified: verification.verified,
      error: verification.verified ? undefined : 'Verification failed',
    };
  }

  buildAddToMemoryCandidates(fieldResults: AutofillFieldResult[]): AddToMemoryCandidate[] {
    const eligibleStatuses = new Set(['unmatched', 'skipped', 'review', 'failed']);
    return fieldResults
      .filter((f) => eligibleStatuses.has(f.status))
      .map((f) => {
        const question = this.getQuestionById(f.questionId);
        if (!question) return null;
        return buildAddToMemoryCandidate(question);
      })
      .filter((c): c is AddToMemoryCandidate => c !== null);
  }

  private setState(state: AutofillSessionState, progress: number, message?: string): void {
    if (this.cancelled) return;
    this.state = state;
    this.onProgress?.(state, progress, message);
  }

  async run(): Promise<AutofillSessionResult> {
    if (this.state !== 'idle') {
      return this.buildResult('failed', [], [], 'Session already active');
    }

    try {
      this.setState('analyzing', 5, 'Analyzing form...');

      if (this.cancelled) {
        return this.buildResult('cancelled', [], []);
      }

      const parser = new GoogleFormsParser();
      if (!parser.canParse(this.document)) {
        return this.buildResult(this.cancelled ? 'cancelled' : 'failed', [], [], 'Not a supported Google Form');
      }

      this.setState('parsing', 15, 'Parsing questions...');
      this.parsedQuestions = parser.parse(this.document);

      if (this.parsedQuestions.length === 0) {
        return this.buildResult('failed', [], [], 'No form questions detected');
      }

      this.observer = new MutationObserver(() => {});
      const form = this.document.querySelector('form');
      if (form) {
        this.observer.observe(form, { childList: true, subtree: true });
      }

      this.setState('matching', 35, 'Matching answers...');
      const matcher = new AnswerMatcher(this.settings);
      const fieldResults: AutofillFieldResult[] = [];
      const reviewCandidates: ReviewCandidate[] = [];
      let exactMatches = 0;
      let strongMatches = 0;
      let skipped = 0;
      let unmatched = 0;
      let filled = 0;
      let verified = 0;

      for (let i = 0; i < this.parsedQuestions.length; i++) {
        if (this.cancelled) break;

        const question = this.parsedQuestions[i]!;
        const match = matcher.matchQuestion(question, this.memories);

        if (!match) {
          unmatched++;
          fieldResults.push({
            questionId: question.id,
            questionText: question.rawText,
            status: 'unmatched',
            reason: 'No matching memory found',
          });
          continue;
        }

        if (match.matchType === 'exact') exactMatches++;
        else if (match.tier === 'very_high' || match.tier === 'high') strongMatches++;

        if (!match.shouldAutoFill) {
          skipped++;
          if (match.tier === 'medium') {
            reviewCandidates.push({
              questionId: question.id,
              questionText: question.rawText,
              memory: match.memory,
              confidence: match.confidence,
              tier: match.tier,
            });
            fieldResults.push({
              questionId: question.id,
              questionText: question.rawText,
              status: 'review',
              confidence: match.confidence,
              memoryId: match.memory.id,
              reason: match.validationErrors.join('; ') || 'Medium confidence - review required',
            });
          } else {
            fieldResults.push({
              questionId: question.id,
              questionText: question.rawText,
              status: 'skipped',
              confidence: match.confidence,
              reason: match.validationErrors.join('; ') || 'Low confidence or ambiguous',
            });
          }
          continue;
        }

        this.setState('filling', 50 + (i / this.parsedQuestions.length) * 30, `Filling: ${question.rawText.slice(0, 30)}...`);

        const filler = getFillerForQuestion(question);
        if (!filler) {
          fieldResults.push({
            questionId: question.id,
            questionText: question.rawText,
            status: 'failed',
            reason: `Unsupported question type: ${question.type}`,
          });
          continue;
        }

        const fillResult = await filler.fill(question, match.memory.value);
        if (!fillResult.success) {
          fieldResults.push({
            questionId: question.id,
            questionText: question.rawText,
            status: 'failed',
            reason: fillResult.error,
          });
          continue;
        }

        filled++;
        this.setState('verifying', 85, 'Verifying filled fields...');

        const verification = await filler.verify(question, match.memory.value);
        if (verification.verified) verified++;

        fieldResults.push({
          questionId: question.id,
          questionText: question.rawText,
          status: verification.verified ? 'filled' : 'failed',
          matchType: match.matchType,
          confidence: match.confidence,
          memoryId: match.memory.id,
          verification,
          reason: verification.verified ? undefined : 'Verification failed',
        });

        debugLog('Filled field', { questionId: question.id, canonicalKey: match.memory.canonicalKey });
      }

      const addToMemoryCandidates = this.buildAddToMemoryCandidates(fieldResults);

      const totalQuestions = this.parsedQuestions.length;
      this.setState('completed', 100, 'Autofill complete');
      const finalState = this.cancelled ? 'cancelled' : 'completed';
      this.cleanup();
      this.state = finalState;

      return {
        sessionId: this.sessionId,
        state: finalState,
        totalQuestions,
        exactMatches,
        strongMatches,
        skipped,
        unmatched,
        filled,
        verified,
        fields: fieldResults,
        reviewCandidates,
        addToMemoryCandidates,
      };
    } catch (err) {
      this.cleanup();
      this.state = 'failed';
      const message = err instanceof Error ? err.message : 'Unknown error';
      return this.buildResult('failed', [], [], message);
    }
  }

  private buildResult(
    state: AutofillSessionState,
    fields: AutofillFieldResult[],
    reviewCandidates: ReviewCandidate[],
    error?: string,
  ): AutofillSessionResult {
    this.cleanup();
    this.state = state;
    return {
      sessionId: this.sessionId,
      state,
      totalQuestions: this.parsedQuestions.length,
      exactMatches: 0,
      strongMatches: 0,
      skipped: 0,
      unmatched: 0,
      filled: 0,
      verified: 0,
      fields,
      reviewCandidates,
      addToMemoryCandidates: [],
      error,
    };
  }
}
