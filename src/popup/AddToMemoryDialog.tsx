import { useEffect, useState } from 'react';
import { MessageType } from '@/shared/messages';
import type { AddToMemoryCandidate, AnswerMemory } from '@/shared/types';
import { buildMemoryFromSaveInput, createMemoryId } from '@/storage/memory-builder';
import { deriveCanonicalKeyFromDisplayKey } from '@/nlp/display-key';

interface AddToMemoryDialogProps {
  candidate: AddToMemoryCandidate;
  onClose: () => void;
  onSaved: (questionId: string, memory: AnswerMemory, filled: boolean) => void;
}

type DialogPhase = 'form' | 'conflict';

export default function AddToMemoryDialog({ candidate, onClose, onSaved }: AddToMemoryDialogProps) {
  const [displayKey, setDisplayKey] = useState(candidate.displayKey);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<DialogPhase>('form');
  const [conflictMemory, setConflictMemory] = useState<AnswerMemory | null>(null);

  useEffect(() => {
    setDisplayKey(candidate.displayKey);
    setValue('');
    setError(null);
    setPhase('form');
    setConflictMemory(null);
  }, [candidate]);

  const buildMemoryPayload = (): AnswerMemory => {
    const base = buildMemoryFromSaveInput({
      displayKey: displayKey.trim(),
      value: value.trim(),
      originalQuestion: candidate.originalQuestion,
      suggestedDisplayKey: candidate.suggestedDisplayKey,
      canonicalKey: candidate.canonicalKey,
      questionType: candidate.questionType,
      options: candidate.options,
      sectionTitle: candidate.sectionTitle,
      entity: candidate.entity,
      intent: candidate.intent,
      qualifiers: candidate.qualifiers,
      aliases: candidate.aliases,
    });

    return {
      ...base,
      id: createMemoryId(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: 0,
    };
  };

  const persistMemory = async (fillAfter: boolean, overwriteId?: string) => {
    if (!displayKey.trim()) {
      setError('Key is required');
      return;
    }
    if (!value.trim()) {
      setError('Value is required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const memory = buildMemoryPayload();
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      const response = await chrome.runtime.sendMessage({
        type: MessageType.SAVE_MEMORY,
        memory,
        mode: overwriteId ? 'update' : 'create',
        overwriteId,
      });

      if (!response?.success) {
        if (response?.error === 'CONFLICT' && response.data) {
          setConflictMemory(response.data as AnswerMemory);
          setPhase('conflict');
          setSaving(false);
          return;
        }
        throw new Error(response?.error ?? 'Failed to save memory');
      }

      const saved = response.data as AnswerMemory;

      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: MessageType.MEMORY_SAVED, memory: saved });

        if (fillAfter) {
          const fillResponse = await chrome.tabs.sendMessage(tab.id, {
            type: MessageType.FILL_QUESTION,
            questionId: candidate.questionId,
            value: saved.value,
          });
          if (!fillResponse?.success) {
            setError(fillResponse?.error ?? 'Saved but fill failed');
            setSaving(false);
            onSaved(candidate.questionId, saved, false);
            return;
          }
        }
      }

      onSaved(candidate.questionId, saved, fillAfter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
      setSaving(false);
    }
  };

  const previewCanonicalKey = deriveCanonicalKeyFromDisplayKey(displayKey, candidate.canonicalKey);

  if (phase === 'conflict' && conflictMemory) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50">
        <div className="bg-white rounded-xl p-4 w-full max-w-sm space-y-3 shadow-lg">
          <h2 className="text-base font-semibold text-gray-900">Memory already exists</h2>
          <p className="text-sm text-gray-600">
            A memory for <span className="font-medium">{conflictMemory.displayKey ?? conflictMemory.originalQuestion}</span> already exists.
          </p>
          <p className="text-xs text-gray-500">
            Current value: {Array.isArray(conflictMemory.value) ? conflictMemory.value.join(', ') : conflictMemory.value}
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <button
              onClick={() => persistMemory(false, conflictMemory.id)}
              disabled={saving}
              className="w-full py-2 px-3 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700 disabled:opacity-50"
            >
              Update existing memory
            </button>
            <button
              onClick={() => persistMemory(true, conflictMemory.id)}
              disabled={saving}
              className="w-full py-2 px-3 border border-brand-300 text-brand-700 rounded-lg text-sm hover:bg-brand-50 disabled:opacity-50"
            >
              Update & Fill field
            </button>
            <button
              onClick={() => {
                setPhase('form');
                setConflictMemory(null);
              }}
              disabled={saving}
              className="w-full py-2 px-3 border border-gray-300 rounded-lg text-sm hover:bg-gray-100"
            >
              Back to edit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50">
      <div className="bg-white rounded-xl p-4 w-full max-w-sm space-y-3 shadow-lg">
        <h2 className="text-base font-semibold text-gray-900">Add to Memory</h2>

        <label className="block">
          <span className="text-xs font-medium text-gray-600">Key</span>
          <input
            value={displayKey}
            onChange={(e) => setDisplayKey(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="e.g. Current Address"
          />
        </label>

        <p className="text-[10px] text-gray-400">Stored as: {previewCanonicalKey}</p>

        <label className="block">
          <span className="text-xs font-medium text-gray-600">Value</span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="Enter your answer"
          />
        </label>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-2 px-3 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => persistMemory(false)}
            disabled={saving}
            className="flex-1 py-2 px-3 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save to Memory'}
          </button>
        </div>

        <button
          onClick={() => persistMemory(true)}
          disabled={saving}
          className="w-full py-2 px-3 border border-brand-300 text-brand-700 rounded-lg text-sm hover:bg-brand-50 disabled:opacity-50"
        >
          Save & Fill
        </button>
      </div>
    </div>
  );
}
