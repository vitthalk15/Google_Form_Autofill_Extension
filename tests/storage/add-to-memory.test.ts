import { describe, it, expect, beforeEach } from 'vitest';
import { buildMemoryFromSaveInput, buildAddToMemoryCandidate, mergeMemoryUpdate } from '@/storage/memory-builder';
import { memoryManager } from '@/storage/answer-memory';
import { AnswerMatcher } from '@/matching/answer-matcher';
import { DEFAULT_SETTINGS, type ParsedQuestion } from '@/shared/types';
import { createDefaultStorage, writeStorage } from '@/storage/storage';
import { STORAGE_KEY } from '@/shared/types';

describe('buildMemoryFromSaveInput', () => {
  it('stores displayKey, canonicalKey, value, and originalQuestion', () => {
    const memory = buildMemoryFromSaveInput({
      displayKey: 'Current Address',
      value: 'Pune, Maharashtra',
      originalQuestion: 'What is your current residential address?',
      suggestedDisplayKey: 'Current Address',
      canonicalKey: 'current_address',
      questionType: 'short_text',
      qualifiers: ['current', 'residential'],
    });

    expect(memory.displayKey).toBe('Current Address');
    expect(memory.canonicalKey).toBe('current_address');
    expect(memory.value).toBe('Pune, Maharashtra');
    expect(memory.originalQuestion).toBe('What is your current residential address?');
    expect(memory.userApproved).toBe(true);
    expect(memory.qualifiers).toContain('current');
  });

  it('preserves edited display key canonical mapping', () => {
    const memory = buildMemoryFromSaveInput({
      displayKey: 'Permanent Address',
      value: 'Mumbai',
      originalQuestion: 'What is your current residential address?',
      suggestedDisplayKey: 'Current Address',
      questionType: 'short_text',
    });

    expect(memory.canonicalKey).toBe('permanent_address');
  });
});

describe('buildAddToMemoryCandidate', () => {
  it('builds candidate from parsed question', () => {
    const question: ParsedQuestion = {
      id: 'q_1',
      rawText: 'What is your Full Name?',
      normalizedText: 'full name',
      type: 'short_text',
      required: true,
    };

    const candidate = buildAddToMemoryCandidate(question);
    expect(candidate.displayKey).toBe('Full Name');
    expect(candidate.canonicalKey).toBe('full_name');
    expect(candidate.originalQuestion).toBe('What is your Full Name?');
    expect(candidate.questionType).toBe('short_text');
  });
});

describe('Add to Memory persistence', () => {
  beforeEach(async () => {
    await writeStorage(createDefaultStorage());
  });

  it('saves memory to chrome.storage.local', async () => {
    const payload = buildMemoryFromSaveInput({
      displayKey: 'Full Name',
      value: 'Vitthal Kendre',
      originalQuestion: 'What is your Full Name?',
      suggestedDisplayKey: 'Full Name',
      canonicalKey: 'full_name',
      questionType: 'short_text',
    });

    const saved = await memoryManager.save({
      ...payload,
      aliases: [],
    });

    const all = await memoryManager.getAll();
    expect(all).toHaveLength(1);
    expect(all[0]!.displayKey).toBe('Full Name');
    expect(all[0]!.value).toBe('Vitthal Kendre');
    expect(all[0]!.originalQuestion).toBe('What is your Full Name?');
    expect(saved.id).toBeDefined();
  });

  it('detects canonical key conflict without overwriting', async () => {
    await memoryManager.save({
      displayKey: 'Full Name',
      canonicalKey: 'full_name',
      value: 'Existing Name',
      originalQuestion: 'Full Name',
      aliases: [],
      confidence: 1,
      userApproved: true,
    });

    const result = await memoryManager.saveWithConflictCheck({
      displayKey: 'Full Name',
      canonicalKey: 'full_name',
      value: 'New Name',
      originalQuestion: 'What is your Full Name?',
      aliases: [],
      confidence: 1,
      userApproved: true,
    });

    expect('conflict' in result).toBe(true);
    const all = await memoryManager.getAll();
    expect(all).toHaveLength(1);
    expect(all[0]!.value).toBe('Existing Name');
  });

  it('allows explicit update via overwriteId', async () => {
    const existing = await memoryManager.save({
      displayKey: 'Full Name',
      canonicalKey: 'full_name',
      value: 'Old Name',
      originalQuestion: 'Full Name',
      aliases: [],
      confidence: 1,
      userApproved: true,
    });

    const incoming = buildMemoryFromSaveInput({
      displayKey: 'Full Name',
      value: 'Vitthal Kendre',
      originalQuestion: 'What is your Full Name?',
      suggestedDisplayKey: 'Full Name',
      canonicalKey: 'full_name',
    });

    const updated = await memoryManager.saveWithConflictCheck(incoming, {
      overwriteId: existing.id,
    });

    expect('conflict' in updated).toBe(false);
    expect((updated as { value: string }).value).toBe('Vitthal Kendre');
  });

  it('newly saved memory matches equivalent question', async () => {
    await memoryManager.save({
      displayKey: 'Full Name',
      canonicalKey: 'full_name',
      value: 'Vitthal Kendre',
      originalQuestion: 'What is your Full Name?',
      aliases: ['Applicant Name'],
      confidence: 1,
      userApproved: true,
      questionType: 'short_text',
    });

    const memories = await memoryManager.getAll();
    const matcher = new AnswerMatcher(DEFAULT_SETTINGS);
    const match = matcher.matchQuestion(
      {
        id: 'q_test',
        rawText: 'Please enter your full name',
        normalizedText: 'full name',
        type: 'short_text',
        required: false,
      },
      memories,
    );

    expect(match).not.toBeNull();
    expect(match!.shouldAutoFill).toBe(true);
    expect(match!.memory.value).toBe('Vitthal Kendre');
  });

  it('cancel does not create memory when save is never called', async () => {
    const before = await memoryManager.getAll();
    expect(before).toHaveLength(0);

    const storage = (globalThis as unknown as { chrome: typeof chrome }).chrome.storage.local;
    const raw = await storage.get(STORAGE_KEY);
    expect(raw[STORAGE_KEY]?.answerMemory ?? []).toHaveLength(0);
  });
});

describe('mergeMemoryUpdate', () => {
  it('merges aliases and updates value', () => {
    const existing = {
      id: 'mem_1',
      displayKey: 'Full Name',
      canonicalKey: 'full_name',
      value: 'Old',
      originalQuestion: 'Full Name',
      aliases: ['Name'],
      confidence: 1,
      userApproved: true,
      createdAt: 1,
      updatedAt: 1,
      usageCount: 0,
    };

    const incoming = buildMemoryFromSaveInput({
      displayKey: 'Full Name',
      value: 'Vitthal Kendre',
      originalQuestion: 'What is your Full Name?',
      suggestedDisplayKey: 'Full Name',
      aliases: ['Applicant Name'],
    });

    const merged = mergeMemoryUpdate(existing, incoming);
    expect(merged.value).toBe('Vitthal Kendre');
    expect(merged.aliases).toContain('What is your Full Name?');
  });
});
