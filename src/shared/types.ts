export type QuestionType =
  | 'short_text'
  | 'paragraph'
  | 'multiple_choice'
  | 'checkbox'
  | 'dropdown'
  | 'date'
  | 'time'
  | 'linear_scale'
  | 'grid'
  | 'unknown';

export type ConfidenceTier = 'very_high' | 'high' | 'medium' | 'low';

export type AutofillSessionState =
  | 'idle'
  | 'analyzing'
  | 'parsing'
  | 'matching'
  | 'validating'
  | 'filling'
  | 'verifying'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface AnswerMemory {
  id: string;
  displayKey?: string;
  canonicalKey: string;
  value: string | string[];
  originalQuestion: string;
  aliases: string[];
  entity?: string;
  intent?: string;
  qualifiers?: string[];
  questionType?: QuestionType;
  options?: string[];
  confidence: number;
  userApproved: boolean;
  createdAt: number;
  updatedAt: number;
  usageCount: number;
}

export interface ProfileMemory {
  full_name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  country?: string;
  college?: string;
  university?: string;
  degree?: string;
  branch?: string;
  graduation_year?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  [key: string]: string | undefined;
}

export interface ExtensionSettings {
  debugMode: boolean;
  confidenceThresholds: {
    veryHigh: number;
    high: number;
    medium: number;
  };
  scoringWeights: {
    lexical: number;
    semantic: number;
    entity: number;
    qualifier: number;
    typeCompatibility: number;
  };
}

export interface StorageSchema {
  version: number;
  profile: ProfileMemory;
  answerMemory: AnswerMemory[];
  settings: ExtensionSettings;
}

export interface ParsedQuestion {
  id: string;
  rawText: string;
  normalizedText: string;
  description?: string;
  sectionTitle?: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  canonicalCandidates?: string[];
  element?: HTMLElement;
  containerElement?: HTMLElement;
}

export interface QuestionUnderstanding {
  normalizedText: string;
  tokens: string[];
  canonicalKey?: string;
  canonicalCandidates: string[];
  entity?: string;
  intent?: string;
  qualifiers: string[];
  isAmbiguous: boolean;
  ambiguityReasons: string[];
}

export interface MatchResult {
  memory: AnswerMemory;
  confidence: number;
  tier: ConfidenceTier;
  matchType: 'exact' | 'canonical' | 'alias' | 'synonym' | 'lexical' | 'semantic';
  signals: MatchSignals;
  validated: boolean;
  validationErrors: string[];
  shouldAutoFill: boolean;
}

export interface MatchSignals {
  lexical: number;
  semantic: number;
  entity: number;
  qualifier: number;
  typeCompatibility: number;
  exactMatch: boolean;
  aliasMatch: boolean;
  canonicalMatch: boolean;
}

export interface FillResult {
  success: boolean;
  questionId: string;
  error?: string;
}

export interface VerificationResult {
  verified: boolean;
  questionId: string;
  expected: string | string[];
  actual: string | string[];
  error?: string;
}

export interface AddToMemoryCandidate {
  questionId: string;
  questionText: string;
  displayKey: string;
  suggestedDisplayKey: string;
  canonicalKey: string;
  originalQuestion: string;
  questionType: QuestionType;
  options?: string[];
  sectionTitle?: string;
  entity?: string;
  intent?: string;
  qualifiers?: string[];
  aliases: string[];
}

export interface AutofillFieldResult {
  questionId: string;
  questionText: string;
  status: 'filled' | 'skipped' | 'review' | 'failed' | 'unmatched';
  matchType?: MatchResult['matchType'];
  confidence?: number;
  memoryId?: string;
  reason?: string;
  verification?: VerificationResult;
}

export interface AutofillSessionResult {
  sessionId: string;
  state: AutofillSessionState;
  totalQuestions: number;
  exactMatches: number;
  strongMatches: number;
  skipped: number;
  unmatched: number;
  filled: number;
  verified: number;
  fields: AutofillFieldResult[];
  reviewCandidates: ReviewCandidate[];
  addToMemoryCandidates: AddToMemoryCandidate[];
  error?: string;
}

export type MemorySaveMode = 'create' | 'update';

export interface MemoryConflictResult {
  conflict: true;
  existing: AnswerMemory;
}

export interface FillQuestionResult {
  questionId: string;
  success: boolean;
  verified: boolean;
  error?: string;
}

export interface ReviewCandidate {
  questionId: string;
  questionText: string;
  memory: AnswerMemory;
  confidence: number;
  tier: ConfidenceTier;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  debugMode: false,
  confidenceThresholds: {
    veryHigh: 0.92,
    high: 0.78,
    medium: 0.55,
  },
  scoringWeights: {
    lexical: 0.3,
    semantic: 0.3,
    entity: 0.15,
    qualifier: 0.15,
    typeCompatibility: 0.1,
  },
};

export const STORAGE_KEY = 'form_memory_autofill_v1';
