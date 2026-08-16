import type {
  AnswerMemory,
  AutofillSessionResult,
  AutofillSessionState,
  ExtensionSettings,
  MemorySaveMode,
  StorageSchema,
} from './types';

export const MessageType = {
  AUTOFILL_REQUEST: 'AUTOFILL_REQUEST',
  AUTOFILL_CANCEL: 'AUTOFILL_CANCEL',
  AUTOFILL_PROGRESS: 'AUTOFILL_PROGRESS',
  AUTOFILL_RESULT: 'AUTOFILL_RESULT',
  GET_PAGE_STATUS: 'GET_PAGE_STATUS',
  PAGE_STATUS: 'PAGE_STATUS',
  GET_MEMORY: 'GET_MEMORY',
  SAVE_MEMORY: 'SAVE_MEMORY',
  UPDATE_MEMORY: 'UPDATE_MEMORY',
  DELETE_MEMORY: 'DELETE_MEMORY',
  GET_STORAGE: 'GET_STORAGE',
  SAVE_STORAGE: 'SAVE_STORAGE',
  EXPORT_MEMORY: 'EXPORT_MEMORY',
  IMPORT_MEMORY: 'IMPORT_MEMORY',
  DELETE_ALL_MEMORY: 'DELETE_ALL_MEMORY',
  GET_MEMORY_DRAFT: 'GET_MEMORY_DRAFT',
  CHECK_MEMORY_CONFLICT: 'CHECK_MEMORY_CONFLICT',
  FILL_QUESTION: 'FILL_QUESTION',
  MEMORY_SAVED: 'MEMORY_SAVED',
} as const;

export type MessageTypeValue = (typeof MessageType)[keyof typeof MessageType];

export interface BaseMessage {
  type: MessageTypeValue;
}

export interface AutofillRequestMessage extends BaseMessage {
  type: typeof MessageType.AUTOFILL_REQUEST;
}

export interface AutofillCancelMessage extends BaseMessage {
  type: typeof MessageType.AUTOFILL_CANCEL;
}

export interface AutofillProgressMessage extends BaseMessage {
  type: typeof MessageType.AUTOFILL_PROGRESS;
  state: AutofillSessionState;
  progress?: number;
  message?: string;
}

export interface AutofillResultMessage extends BaseMessage {
  type: typeof MessageType.AUTOFILL_RESULT;
  result: AutofillSessionResult;
}

export interface GetPageStatusMessage extends BaseMessage {
  type: typeof MessageType.GET_PAGE_STATUS;
}

export interface PageStatusMessage extends BaseMessage {
  type: typeof MessageType.PAGE_STATUS;
  isGoogleForm: boolean;
  formDetected: boolean;
  isIdle: boolean;
}

export interface GetMemoryMessage extends BaseMessage {
  type: typeof MessageType.GET_MEMORY;
}

export interface SaveMemoryMessage extends BaseMessage {
  type: typeof MessageType.SAVE_MEMORY;
  memory: AnswerMemory;
  mode?: MemorySaveMode;
  overwriteId?: string;
}

export interface GetMemoryDraftMessage extends BaseMessage {
  type: typeof MessageType.GET_MEMORY_DRAFT;
  questionId: string;
}

export interface CheckMemoryConflictMessage extends BaseMessage {
  type: typeof MessageType.CHECK_MEMORY_CONFLICT;
  canonicalKey: string;
}

export interface FillQuestionMessage extends BaseMessage {
  type: typeof MessageType.FILL_QUESTION;
  questionId: string;
  value: string | string[];
}

export interface MemorySavedMessage extends BaseMessage {
  type: typeof MessageType.MEMORY_SAVED;
  memory: AnswerMemory;
}

export interface UpdateMemoryMessage extends BaseMessage {
  type: typeof MessageType.UPDATE_MEMORY;
  memory: AnswerMemory;
}

export interface DeleteMemoryMessage extends BaseMessage {
  type: typeof MessageType.DELETE_MEMORY;
  id: string;
}

export interface GetStorageMessage extends BaseMessage {
  type: typeof MessageType.GET_STORAGE;
}

export interface SaveStorageMessage extends BaseMessage {
  type: typeof MessageType.SAVE_STORAGE;
  storage: StorageSchema;
}

export interface ExportMemoryMessage extends BaseMessage {
  type: typeof MessageType.EXPORT_MEMORY;
}

export interface ImportMemoryMessage extends BaseMessage {
  type: typeof MessageType.IMPORT_MEMORY;
  data: string;
  mode: 'merge' | 'replace';
}

export interface DeleteAllMemoryMessage extends BaseMessage {
  type: typeof MessageType.DELETE_ALL_MEMORY;
}

export type ExtensionMessage =
  | AutofillRequestMessage
  | AutofillCancelMessage
  | AutofillProgressMessage
  | AutofillResultMessage
  | GetPageStatusMessage
  | PageStatusMessage
  | GetMemoryMessage
  | SaveMemoryMessage
  | UpdateMemoryMessage
  | DeleteMemoryMessage
  | GetStorageMessage
  | SaveStorageMessage
  | ExportMemoryMessage
  | ImportMemoryMessage
  | DeleteAllMemoryMessage
  | GetMemoryDraftMessage
  | CheckMemoryConflictMessage
  | FillQuestionMessage
  | MemorySavedMessage;

const VALID_TYPES = new Set<string>(Object.values(MessageType));

export function isValidMessage(msg: unknown): msg is ExtensionMessage {
  if (!msg || typeof msg !== 'object') return false;
  const type = (msg as BaseMessage).type;
  return typeof type === 'string' && VALID_TYPES.has(type);
}

export function createMessage<T extends ExtensionMessage>(message: T): T {
  return message;
}

export type MessageResponse<T = unknown> =
  | { success: true; data?: T }
  | { success: false; error: string; data?: T };

export interface StorageExportPayload {
  schemaVersion: number;
  exportedAt: number;
  profile: StorageSchema['profile'];
  answerMemory: AnswerMemory[];
  settings: ExtensionSettings;
}
