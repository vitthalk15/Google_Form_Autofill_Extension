import { storage as browserStorage } from '@/shared/browser';
import { CURRENT_STORAGE_VERSION } from '@/shared/constants';
import { DEFAULT_SETTINGS, STORAGE_KEY, type StorageSchema } from '@/shared/types';

export function createDefaultStorage(): StorageSchema {
  return {
    version: CURRENT_STORAGE_VERSION,
    profile: {},
    answerMemory: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function migrateStorage(data: unknown): StorageSchema {
  if (!data || typeof data !== 'object') {
    return createDefaultStorage();
  }

  const record = data as Partial<StorageSchema>;
  const version = typeof record.version === 'number' ? record.version : 0;

  if (version === CURRENT_STORAGE_VERSION) {
    return normalizeStorage(record);
  }

  let migrated = createDefaultStorage();

  if (version < 1) {
    migrated = migrateToV1(record, migrated);
  }

  migrated.version = CURRENT_STORAGE_VERSION;
  return migrated;
}

function migrateToV1(old: Partial<StorageSchema>, base: StorageSchema): StorageSchema {
  return {
    ...base,
    profile: old.profile ?? base.profile,
    answerMemory: Array.isArray(old.answerMemory) ? old.answerMemory : base.answerMemory,
    settings: old.settings ? { ...base.settings, ...old.settings } : base.settings,
  };
}

function normalizeStorage(partial: Partial<StorageSchema>): StorageSchema {
  const defaults = createDefaultStorage();
  return {
    version: CURRENT_STORAGE_VERSION,
    profile: partial.profile ?? defaults.profile,
    answerMemory: Array.isArray(partial.answerMemory) ? partial.answerMemory : [],
    settings: {
      ...defaults.settings,
      ...(partial.settings ?? {}),
      confidenceThresholds: {
        ...defaults.settings.confidenceThresholds,
        ...(partial.settings?.confidenceThresholds ?? {}),
      },
      scoringWeights: {
        ...defaults.settings.scoringWeights,
        ...(partial.settings?.scoringWeights ?? {}),
      },
    },
  };
}

export function validateStorageSchema(data: unknown): data is StorageSchema {
  if (!data || typeof data !== 'object') return false;
  const record = data as StorageSchema;
  return (
    typeof record.version === 'number' &&
    typeof record.profile === 'object' &&
    Array.isArray(record.answerMemory) &&
    typeof record.settings === 'object'
  );
}

export async function readStorage(): Promise<StorageSchema> {
  const result = await browserStorage.local.get(STORAGE_KEY);
  const raw = result[STORAGE_KEY];
  return migrateStorage(raw);
}

export async function writeStorage(storage: StorageSchema): Promise<void> {
  await browserStorage.local.set({ [STORAGE_KEY]: storage });
}

export async function clearStorage(): Promise<void> {
  await browserStorage.local.remove(STORAGE_KEY);
}
