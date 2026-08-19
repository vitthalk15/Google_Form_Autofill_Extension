import { useCallback, useEffect, useState } from 'react';
import { MessageType } from '@/shared/messages';
import type { AnswerMemory } from '@/shared/types';
import { generateId } from '@/shared/utils';

async function sendMessage<T>(type: string, payload?: Record<string, unknown>): Promise<T> {
  const response = await chrome.runtime.sendMessage({ type, ...payload });
  if (!response?.success) throw new Error(response?.error ?? 'Request failed');
  return response.data as T;
}

export default function App() {
  const [memories, setMemories] = useState<AnswerMemory[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AnswerMemory | null>(null);

  const loadMemories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await sendMessage<AnswerMemory[]>(MessageType.GET_MEMORY);
      setMemories(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const filtered = memories.filter(
    (m) =>
      m.originalQuestion.toLowerCase().includes(search.toLowerCase()) ||
      m.canonicalKey.toLowerCase().includes(search.toLowerCase()) ||
      m.aliases.some((a) => a.toLowerCase().includes(search.toLowerCase())),
  );

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this memory entry?')) return;
    await sendMessage(MessageType.DELETE_MEMORY, { id });
    await loadMemories();
  };

  const handleDeleteAll = async () => {
    if (!confirm('Delete ALL saved answers? This cannot be undone.')) return;
    await sendMessage(MessageType.DELETE_ALL_MEMORY);
    await loadMemories();
  };

  const handleExport = async () => {
    const data = await sendMessage<string>(MessageType.EXPORT_MEMORY);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `google-form-autofill-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const mode = confirm('Replace existing data? Cancel to merge.') ? 'replace' : 'merge';
    await sendMessage(MessageType.IMPORT_MEMORY, { data: text, mode });
    await loadMemories();
    e.target.value = '';
  };

  const handleSave = async (memory: AnswerMemory) => {
    if (memory.id && memories.find((m) => m.id === memory.id)) {
      await sendMessage(MessageType.UPDATE_MEMORY, { memory });
    } else {
      await sendMessage(MessageType.SAVE_MEMORY, { memory });
    }
    setEditing(null);
    await loadMemories();
  };

  const handleAddNew = () => {
    setEditing({
      id: generateId(),
      canonicalKey: '',
      value: '',
      originalQuestion: '',
      aliases: [],
      confidence: 1,
      userApproved: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: 0,
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Personal Answer Memory</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage saved answers used for autofill. Data stays on your device.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          type="text"
          placeholder="Search memories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <button
          onClick={handleAddNew}
          className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700"
        >
          Add Answer
        </button>
        <button
          onClick={handleExport}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-100"
        >
          Export
        </button>
        <label className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 cursor-pointer">
          Import
          <input type="file" accept=".json" onChange={handleImport} className="hidden" />
        </label>
        <button
          onClick={handleDeleteAll}
          className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm hover:bg-red-50"
        >
          Delete All
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-500">No saved answers yet. Add your first answer above.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <MemoryCard
              key={m.id}
              memory={m}
              onEdit={() => setEditing(m)}
              onDelete={() => handleDelete(m.id)}
            />
          ))}
        </div>
      )}

      {editing && (
        <EditModal
          memory={editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function MemoryCard({
  memory,
  onEdit,
  onDelete,
}: {
  memory: AnswerMemory;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const displayValue = Array.isArray(memory.value) ? memory.value.join(', ') : memory.value;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex justify-between items-start">
        <div>
          <p className="font-medium text-gray-900">{memory.displayKey ?? memory.originalQuestion}</p>
          <p className="text-xs text-gray-500 mt-1">Key: {memory.canonicalKey}</p>
          <p className="text-sm text-gray-700 mt-2">{displayValue}</p>
          {memory.aliases.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              Aliases: {memory.aliases.join(', ')}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={onEdit} className="text-xs text-brand-600 hover:underline">
            Edit
          </button>
          <button onClick={onDelete} className="text-xs text-red-600 hover:underline">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({
  memory,
  onSave,
  onCancel,
}: {
  memory: AnswerMemory;
  onSave: (m: AnswerMemory) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(memory);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-lg space-y-4">
        <h2 className="text-lg font-semibold">
          {memory.originalQuestion ? 'Edit Answer' : 'Add Answer'}
        </h2>

        <label className="block">
          <span className="text-sm text-gray-600">Question / Key</span>
          <input
            value={form.originalQuestion}
            onChange={(e) => setForm({ ...form, originalQuestion: e.target.value })}
            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-600">Canonical Key</span>
          <input
            value={form.canonicalKey}
            onChange={(e) => setForm({ ...form, canonicalKey: e.target.value })}
            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
            placeholder="e.g. full_name"
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-600">Answer</span>
          <input
            value={Array.isArray(form.value) ? form.value.join(', ') : form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
          />
        </label>

        <label className="block">
          <span className="text-sm text-gray-600">Aliases (comma-separated)</span>
          <input
            value={form.aliases.join(', ')}
            onChange={(e) =>
              setForm({
                ...form,
                aliases: e.target.value
                  .split(',')
                  .map((a) => a.trim())
                  .filter(Boolean),
              })
            }
            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
          />
        </label>

        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} className="px-4 py-2 text-sm border rounded-lg">
            Cancel
          </button>
          <button
            onClick={() => onSave({ ...form, updatedAt: Date.now(), userApproved: true })}
            className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
