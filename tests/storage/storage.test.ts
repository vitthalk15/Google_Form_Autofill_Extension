import { describe, it, expect } from 'vitest';
import { migrateStorage, createDefaultStorage, validateStorageSchema } from '@/storage/storage';
import { CURRENT_STORAGE_VERSION } from '@/shared/constants';

describe('Storage', () => {
  it('creates default storage with correct version', () => {
    const storage = createDefaultStorage();
    expect(storage.version).toBe(CURRENT_STORAGE_VERSION);
    expect(storage.answerMemory).toEqual([]);
  });

  it('migrates from version 0 to current', () => {
    const old = { profile: { full_name: 'Test' }, answerMemory: [] };
    const migrated = migrateStorage(old);
    expect(migrated.version).toBe(CURRENT_STORAGE_VERSION);
    expect(migrated.profile.full_name).toBe('Test');
  });

  it('validates storage schema', () => {
    const storage = createDefaultStorage();
    expect(validateStorageSchema(storage)).toBe(true);
    expect(validateStorageSchema(null)).toBe(false);
    expect(validateStorageSchema({ version: 1 })).toBe(false);
  });
});

describe('Privacy', () => {
  it('does not persist temporary form data in storage schema', () => {
    const storage = createDefaultStorage();
    expect(storage).not.toHaveProperty('parsedForms');
    expect(storage).not.toHaveProperty('formHistory');
    expect(storage).not.toHaveProperty('browsingHistory');
  });
});
