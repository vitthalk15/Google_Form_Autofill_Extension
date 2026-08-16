import {
  MessageType,
  isValidMessage,
  type ExtensionMessage,
  type MessageResponse,
} from '@/shared/messages';
import { guardAgainstSubmission } from '@/shared/security-guard';
import { setDebugMode } from '@/shared/utils';
import { readStorage } from '@/storage/storage';
import { AutofillSession } from '@/content/session/autofill-session';
import { buildAddToMemoryCandidate } from '@/storage/memory-builder';
import type { AnswerMemory } from '@/shared/types';

let activeSession: AutofillSession | null = null;
let postAutofillSession: AutofillSession | null = null;
let isIdle = true;

guardAgainstSubmission(document);

function sendProgress(state: import('@/shared/types').AutofillSessionState, progress: number, message?: string): void {
  chrome.runtime.sendMessage({
    type: MessageType.AUTOFILL_PROGRESS,
    state,
    progress,
    message,
  });
}

function clearPostAutofillSession(): void {
  postAutofillSession?.clearParsedQuestions();
  postAutofillSession = null;
}

async function handleAutofillRequest(): Promise<MessageResponse> {
  if (activeSession && !isIdle) {
    return { success: false, error: 'Autofill session already in progress' };
  }

  clearPostAutofillSession();

  const storage = await readStorage();
  setDebugMode(storage.settings.debugMode);

  isIdle = false;
  activeSession = new AutofillSession(
    document,
    storage.answerMemory,
    storage.settings,
    sendProgress,
  );

  const result = await activeSession.run();
  postAutofillSession = activeSession;
  isIdle = true;
  activeSession = null;

  chrome.runtime.sendMessage({
    type: MessageType.AUTOFILL_RESULT,
    result,
  });

  return { success: true, data: result };
}

function handleAutofillCancel(): MessageResponse {
  if (activeSession) {
    activeSession.cancel();
    activeSession = null;
    isIdle = true;
  }
  return { success: true };
}

function handleGetPageStatus(): MessageResponse {
  const isGoogleForm = window.location.href.includes('docs.google.com/forms');
  const formDetected = isGoogleForm && document.querySelector('form') !== null;

  return {
    success: true,
    data: {
      type: MessageType.PAGE_STATUS,
      isGoogleForm,
      formDetected,
      isIdle,
    },
  };
}

function handleGetMemoryDraft(questionId: string): MessageResponse {
  const session = postAutofillSession;
  if (!session) {
    return { success: false, error: 'No active autofill session context' };
  }

  const question = session.getQuestionById(questionId);
  if (!question) {
    return { success: false, error: 'Question not found' };
  }

  return { success: true, data: buildAddToMemoryCandidate(question) };
}

async function handleFillQuestion(
  questionId: string,
  value: string | string[],
): Promise<MessageResponse> {
  const session = postAutofillSession;
  if (!session) {
    return { success: false, error: 'No active autofill session context' };
  }

  const result = await session.fillQuestion(questionId, value);
  if (!result.success) {
    return { success: false, error: result.error ?? 'Fill failed' };
  }
  return { success: true, data: result };
}

function handleMemorySaved(memory: AnswerMemory): MessageResponse {
  postAutofillSession?.addMemoryToSession(memory);
  return { success: true };
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isValidMessage(message)) {
    sendResponse({ success: false, error: 'Invalid message' });
    return false;
  }

  const msg = message as ExtensionMessage;

  switch (msg.type) {
    case MessageType.AUTOFILL_REQUEST:
      handleAutofillRequest().then(sendResponse);
      return true;

    case MessageType.AUTOFILL_CANCEL:
      sendResponse(handleAutofillCancel());
      return false;

    case MessageType.GET_PAGE_STATUS:
      sendResponse(handleGetPageStatus());
      return false;

    case MessageType.GET_MEMORY_DRAFT:
      sendResponse(handleGetMemoryDraft(msg.questionId));
      return false;

    case MessageType.FILL_QUESTION:
      handleFillQuestion(msg.questionId, msg.value).then(sendResponse);
      return true;

    case MessageType.MEMORY_SAVED:
      sendResponse(handleMemorySaved(msg.memory));
      return false;

    default:
      sendResponse({ success: false, error: 'Unsupported message in content script' });
      return false;
  }
});

export {};
