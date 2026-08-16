import {
  MessageType,
  isValidMessage,
  type ExtensionMessage,
  type MessageResponse,
  type StorageExportPayload,
} from '@/shared/messages';
import { CURRENT_STORAGE_VERSION } from '@/shared/constants';
import { createDefaultStorage, migrateStorage, readStorage, writeStorage, validateStorageSchema } from '@/storage/storage';
import { memoryManager } from '@/storage/answer-memory';
import { mergeMemoryUpdate } from '@/storage/memory-builder';
import { safeJsonParse } from '@/shared/utils';

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await readStorage();
  if (!existing.answerMemory.length) {
    await writeStorage(createDefaultStorage());
  }
});

async function handleMessage(message: ExtensionMessage): Promise<MessageResponse> {
  switch (message.type) {
    case MessageType.GET_MEMORY: {
      const memories = await memoryManager.getAll();
      return { success: true, data: memories };
    }

    case MessageType.SAVE_MEMORY: {
      if (message.overwriteId) {
        const existing = await memoryManager.getById(message.overwriteId);
        if (!existing) {
          return { success: false, error: 'Memory to update not found' };
        }
        const merged = mergeMemoryUpdate(existing, message.memory);
        const updated = await memoryManager.update(merged);
        return { success: true, data: updated };
      }

      const result = await memoryManager.saveWithConflictCheck(message.memory, {
        mode: message.mode ?? 'create',
      });

      if ('conflict' in result) {
        return { success: false, error: 'CONFLICT', data: result.conflict };
      }

      return { success: true, data: result };
    }

    case MessageType.CHECK_MEMORY_CONFLICT: {
      const existing = await memoryManager.findByCanonicalKey(message.canonicalKey);
      return { success: true, data: existing ?? null };
    }

    case MessageType.UPDATE_MEMORY: {
      const updated = await memoryManager.update(message.memory);
      return { success: true, data: updated };
    }

    case MessageType.DELETE_MEMORY: {
      await memoryManager.delete(message.id);
      return { success: true };
    }

    case MessageType.GET_STORAGE: {
      const storage = await readStorage();
      return { success: true, data: storage };
    }

    case MessageType.SAVE_STORAGE: {
      await writeStorage(message.storage);
      return { success: true };
    }

    case MessageType.EXPORT_MEMORY: {
      const storage = await readStorage();
      const payload: StorageExportPayload = {
        schemaVersion: CURRENT_STORAGE_VERSION,
        exportedAt: Date.now(),
        profile: storage.profile,
        answerMemory: storage.answerMemory,
        settings: storage.settings,
      };
      return { success: true, data: JSON.stringify(payload, null, 2) };
    }

    case MessageType.IMPORT_MEMORY: {
      const parsed = safeJsonParse<StorageExportPayload>(message.data);
      if (!parsed || !parsed.answerMemory) {
        return { success: false, error: 'Invalid import data' };
      }
      const migrated = migrateStorage({
        version: parsed.schemaVersion,
        profile: parsed.profile,
        answerMemory: parsed.answerMemory,
        settings: parsed.settings,
      });
      if (!validateStorageSchema(migrated)) {
        return { success: false, error: 'Imported data failed validation' };
      }
      if (message.mode === 'replace') {
        await memoryManager.replaceStorage(migrated);
      } else {
        await memoryManager.mergeStorage(migrated);
      }
      return { success: true };
    }

    case MessageType.DELETE_ALL_MEMORY: {
      await memoryManager.deleteAll();
      return { success: true };
    }

    default:
      return { success: false, error: 'Unsupported message in service worker' };
  }
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isValidMessage(message)) {
    sendResponse({ success: false, error: 'Invalid message' });
    return false;
  }

  handleMessage(message).then(sendResponse);
  return true;
});

export {};
