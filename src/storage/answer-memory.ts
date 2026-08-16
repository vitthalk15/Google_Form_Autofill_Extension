import type { AnswerMemory, ProfileMemory, StorageSchema } from '@/shared/types';
import { generateId } from '@/shared/utils';
import { readStorage, writeStorage } from './storage';

export class AnswerMemoryManager {
  async getAll(): Promise<AnswerMemory[]> {
    const storage = await readStorage();
    return storage.answerMemory;
  }

  async getById(id: string): Promise<AnswerMemory | undefined> {
    const storage = await readStorage();
    return storage.answerMemory.find((m) => m.id === id);
  }

  async findByCanonicalKey(canonicalKey: string): Promise<AnswerMemory | undefined> {
    const storage = await readStorage();
    return storage.answerMemory.find((m) => m.canonicalKey === canonicalKey);
  }

  async saveWithConflictCheck(
    memory: Omit<AnswerMemory, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'> & { id?: string },
    options?: { mode?: 'create' | 'update'; overwriteId?: string },
  ): Promise<AnswerMemory | { conflict: AnswerMemory }> {
    const mode = options?.mode ?? 'create';

    if (mode === 'create' && !options?.overwriteId) {
      const existing = await this.findByCanonicalKey(memory.canonicalKey);
      if (existing) {
        return { conflict: existing };
      }
    }

    if (options?.overwriteId) {
      const storage = await readStorage();
      const existing = storage.answerMemory.find((m) => m.id === options.overwriteId);
      if (!existing) {
        throw new Error('Memory to update not found');
      }
      const updated: AnswerMemory = {
        ...existing,
        ...memory,
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: Date.now(),
        usageCount: existing.usageCount,
      };
      return this.update(updated);
    }

    return this.save(memory);
  }

  async save(memory: Omit<AnswerMemory, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'> & { id?: string }): Promise<AnswerMemory> {
    const storage = await readStorage();
    const now = Date.now();
    const entry: AnswerMemory = {
      ...memory,
      id: memory.id ?? generateId(),
      createdAt: memory.id ? (storage.answerMemory.find((m) => m.id === memory.id)?.createdAt ?? now) : now,
      updatedAt: now,
      usageCount: memory.id ? (storage.answerMemory.find((m) => m.id === memory.id)?.usageCount ?? 0) : 0,
    };

    const index = storage.answerMemory.findIndex((m) => m.id === entry.id);
    if (index >= 0) {
      storage.answerMemory[index] = entry;
    } else {
      storage.answerMemory.push(entry);
    }

    await writeStorage(storage);
    return entry;
  }

  async update(memory: AnswerMemory): Promise<AnswerMemory> {
    return this.save(memory);
  }

  async delete(id: string): Promise<void> {
    const storage = await readStorage();
    storage.answerMemory = storage.answerMemory.filter((m) => m.id !== id);
    await writeStorage(storage);
  }

  async deleteAll(): Promise<void> {
    const storage = await readStorage();
    storage.answerMemory = [];
    storage.profile = {};
    await writeStorage(storage);
  }

  async incrementUsage(id: string): Promise<void> {
    const storage = await readStorage();
    const memory = storage.answerMemory.find((m) => m.id === id);
    if (memory) {
      memory.usageCount += 1;
      memory.updatedAt = Date.now();
      await writeStorage(storage);
    }
  }

  async getProfile(): Promise<ProfileMemory> {
    const storage = await readStorage();
    return storage.profile;
  }

  async updateProfile(profile: ProfileMemory): Promise<void> {
    const storage = await readStorage();
    storage.profile = { ...storage.profile, ...profile };
    await writeStorage(storage);
  }

  async getFullStorage(): Promise<StorageSchema> {
    return readStorage();
  }

  async replaceStorage(data: StorageSchema): Promise<void> {
    await writeStorage(data);
  }

  async mergeStorage(data: StorageSchema): Promise<void> {
    const current = await readStorage();
    const mergedIds = new Set(current.answerMemory.map((m) => m.id));
    const newMemories = data.answerMemory.filter((m) => !mergedIds.has(m.id));

    await writeStorage({
      ...current,
      profile: { ...current.profile, ...data.profile },
      answerMemory: [...current.answerMemory, ...newMemories],
      settings: { ...current.settings, ...data.settings },
    });
  }
}

export const memoryManager = new AnswerMemoryManager();
