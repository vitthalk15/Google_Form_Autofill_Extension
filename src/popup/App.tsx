import { useCallback, useEffect, useState } from 'react';
import {
  MessageType,
  type AutofillResultMessage,
  type AutofillProgressMessage,
  type PageStatusMessage,
} from '@/shared/messages';
import type { AddToMemoryCandidate, AnswerMemory, AutofillSessionResult, AutofillSessionState } from '@/shared/types';
import AddToMemoryDialog from './AddToMemoryDialog';

type PopupState = 'idle' | 'processing' | 'completed' | 'error';

export default function App() {
  const [popupState, setPopupState] = useState<PopupState>('idle');
  const [pageStatus, setPageStatus] = useState<PageStatusMessage | null>(null);
  const [sessionState, setSessionState] = useState<AutofillSessionState>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [result, setResult] = useState<AutofillSessionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addMemoryCandidate, setAddMemoryCandidate] = useState<AddToMemoryCandidate | null>(null);
  const [savedQuestionIds, setSavedQuestionIds] = useState<Set<string>>(new Set());
  const [filledQuestionIds, setFilledQuestionIds] = useState<Set<string>>(new Set());

  const refreshPageStatus = useCallback(async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return;

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: MessageType.GET_PAGE_STATUS,
      });

      if (response?.success && response.data) {
        setPageStatus(response.data as PageStatusMessage);
      } else {
        setPageStatus({
          type: MessageType.PAGE_STATUS,
          isGoogleForm: tab.url?.includes('docs.google.com/forms') ?? false,
          formDetected: false,
          isIdle: true,
        });
      }
    } catch {
      setPageStatus({
        type: MessageType.PAGE_STATUS,
        isGoogleForm: false,
        formDetected: false,
        isIdle: true,
      });
    }
  }, []);

  useEffect(() => {
    refreshPageStatus();

    const listener = (message: AutofillProgressMessage | AutofillResultMessage) => {
      if (message.type === MessageType.AUTOFILL_PROGRESS) {
        setSessionState(message.state);
        setProgress(message.progress ?? 0);
        setProgressMessage(message.message ?? '');
      }
      if (message.type === MessageType.AUTOFILL_RESULT) {
        setResult(message.result);
        setPopupState(message.result.state === 'failed' ? 'error' : 'completed');
        if (message.result.error) setError(message.result.error);
        setSavedQuestionIds(new Set());
        setFilledQuestionIds(new Set());
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [refreshPageStatus]);

  const handleAutofill = async () => {
    setPopupState('processing');
    setError(null);
    setResult(null);
    setProgress(0);
    setAddMemoryCandidate(null);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        setError('No active tab found');
        setPopupState('error');
        return;
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: MessageType.AUTOFILL_REQUEST,
      });

      if (!response?.success) {
        setError(response?.error ?? 'Autofill failed to start');
        setPopupState('error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to communicate with page');
      setPopupState('error');
    }
  };

  const handleCancel = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: MessageType.AUTOFILL_CANCEL });
      }
    } catch {
      // ignore
    }
    setPopupState('idle');
    setResult(null);
    setAddMemoryCandidate(null);
  };

  const handleReset = () => {
    setPopupState('idle');
    setResult(null);
    setError(null);
    setAddMemoryCandidate(null);
    setSavedQuestionIds(new Set());
    setFilledQuestionIds(new Set());
    refreshPageStatus();
  };

  const handleMemorySaved = (questionId: string, _memory: AnswerMemory, filled: boolean) => {
    setSavedQuestionIds((prev) => new Set(prev).add(questionId));
    if (filled) {
      setFilledQuestionIds((prev) => new Set(prev).add(questionId));
    }
    setAddMemoryCandidate(null);
  };

  return (
    <div className="p-4 bg-gray-50 min-h-[200px]">
      <header className="mb-4">
        <h1 className="text-lg font-semibold text-gray-900">Form Memory Autofill</h1>
        <p className="text-xs text-gray-500 mt-1">Autofill only. Never submits forms.</p>
      </header>

      {popupState === 'idle' && (
        <IdleView pageStatus={pageStatus} onAutofill={handleAutofill} />
      )}

      {popupState === 'processing' && (
        <ProcessingView
          sessionState={sessionState}
          progress={progress}
          message={progressMessage}
          onCancel={handleCancel}
        />
      )}

      {popupState === 'completed' && result && (
        <CompletedView
          result={result}
          savedQuestionIds={savedQuestionIds}
          filledQuestionIds={filledQuestionIds}
          onAddToMemory={setAddMemoryCandidate}
          onDone={handleReset}
        />
      )}

      {popupState === 'error' && (
        <ErrorView error={error} onRetry={handleReset} />
      )}

      {addMemoryCandidate && (
        <AddToMemoryDialog
          candidate={addMemoryCandidate}
          onClose={() => setAddMemoryCandidate(null)}
          onSaved={handleMemorySaved}
        />
      )}
    </div>
  );
}

function IdleView({
  pageStatus,
  onAutofill,
}: {
  pageStatus: PageStatusMessage | null;
  onAutofill: () => void;
}) {
  const isForm = pageStatus?.isGoogleForm;
  const formDetected = pageStatus?.formDetected;

  return (
    <div className="space-y-4">
      {isForm ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <p className="text-sm text-green-800 font-medium">Google Form detected</p>
          <p className="text-xs text-green-600 mt-1">
            Nothing will happen until you click Autofill.
          </p>
        </div>
      ) : (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-sm text-yellow-800">No Google Form detected on this page.</p>
        </div>
      )}

      <button
        onClick={onAutofill}
        disabled={!isForm}
        className="w-full py-2.5 px-4 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        AUTOFILL
      </button>

      {!formDetected && isForm && (
        <p className="text-xs text-gray-500 text-center">
          Form may still be loading. Try again after the page fully loads.
        </p>
      )}

      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          chrome.runtime.openOptionsPage();
        }}
        className="block text-center text-xs text-brand-600 hover:underline"
      >
        Manage Answer Memory
      </a>
    </div>
  );
}

function ProcessingView({
  sessionState,
  progress,
  message,
  onCancel,
}: {
  sessionState: AutofillSessionState;
  progress: number;
  message: string;
  onCancel: () => void;
}) {
  const stateLabels: Record<string, string> = {
    analyzing: 'Analyzing...',
    parsing: 'Parsing...',
    matching: 'Matching...',
    validating: 'Validating...',
    filling: 'Filling...',
    verifying: 'Verifying...',
  };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="text-sm font-medium text-gray-700">
          {stateLabels[sessionState] ?? 'Processing...'}
        </p>
        {message && <p className="text-xs text-gray-500 mt-1">{message}</p>}
      </div>

      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-brand-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        onClick={onCancel}
        className="w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 text-sm"
      >
        Cancel
      </button>
    </div>
  );
}

function CompletedView({
  result,
  savedQuestionIds,
  filledQuestionIds,
  onAddToMemory,
  onDone,
}: {
  result: AutofillSessionResult;
  savedQuestionIds: Set<string>;
  filledQuestionIds: Set<string>;
  onAddToMemory: (candidate: AddToMemoryCandidate) => void;
  onDone: () => void;
}) {
  const candidateMap = new Map(
    (result.addToMemoryCandidates ?? []).map((c) => [c.questionId, c]),
  );

  const fieldsNeedingMemory = result.fields.filter((f) =>
    ['unmatched', 'skipped', 'review', 'failed'].includes(f.status),
  );

  return (
    <div className="space-y-3">
      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
        <p className="text-sm font-medium text-green-800">Autofill complete</p>
      </div>

      <div className="text-sm text-gray-700 space-y-1">
        <p>{result.totalQuestions} questions detected</p>
        <p>{result.exactMatches} exact matches</p>
        <p>{result.strongMatches} strong matches</p>
        <p>{result.skipped} skipped</p>
        <p>{result.unmatched} unmatched</p>
        <p className="font-medium">{result.filled} fields filled</p>
        <p>{result.verified} verified</p>
      </div>

      {fieldsNeedingMemory.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
          <p className="text-xs font-medium text-gray-700">Questions without trusted answers</p>
          {fieldsNeedingMemory.map((field) => {
            const candidate = candidateMap.get(field.questionId);
            const isSaved = savedQuestionIds.has(field.questionId);
            const isFilled = filledQuestionIds.has(field.questionId);

            return (
              <div key={field.questionId} className="border-t border-gray-100 pt-2 first:border-t-0 first:pt-0">
                <p className="text-xs text-gray-800 truncate" title={field.questionText}>
                  {field.questionText}
                </p>
                {isSaved ? (
                  <p className="text-[10px] text-green-600 mt-1">
                    Saved to memory{isFilled ? ' and filled' : ''}
                  </p>
                ) : candidate ? (
                  <button
                    onClick={() => onAddToMemory(candidate)}
                    className="mt-1 text-xs text-brand-600 hover:text-brand-700 font-medium"
                  >
                    + Add to Memory
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {result.reviewCandidates.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-xs font-medium text-yellow-800 mb-2">Review needed:</p>
          {result.reviewCandidates.map((c) => (
            <p key={c.questionId} className="text-xs text-yellow-700">
              {c.questionText} ({Math.round(c.confidence * 100)}%)
            </p>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-500 italic">
        The form has NOT been submitted. Review and submit manually.
      </p>

      <button
        onClick={onDone}
        className="w-full py-2 px-4 bg-brand-600 text-white rounded-lg hover:bg-brand-700 text-sm"
      >
        Done
      </button>
    </div>
  );
}

function ErrorView({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div className="space-y-3">
      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
        <p className="text-sm text-red-800 font-medium">Autofill stopped</p>
        <p className="text-xs text-red-600 mt-1">{error ?? 'Unknown error'}</p>
        <p className="text-xs text-red-500 mt-2 italic">
          No form submission was performed.
        </p>
      </div>
      <button
        onClick={onRetry}
        className="w-full py-2 px-4 border border-gray-300 rounded-lg hover:bg-gray-100 text-sm"
      >
        Back
      </button>
    </div>
  );
}
