import '@testing-library/jest-dom';

// Mock chrome API for tests
const storageData: Record<string, unknown> = {};

globalThis.chrome = {
  storage: {
    local: {
      get: vi.fn((keys: string | string[] | Record<string, unknown>) => {
        const key = typeof keys === 'string' ? keys : Object.keys(keys as object)[0];
        return Promise.resolve({ [key as string]: storageData[key as string] });
      }),
      set: vi.fn((items: Record<string, unknown>) => {
        Object.assign(storageData, items);
        return Promise.resolve();
      }),
      remove: vi.fn((keys: string | string[]) => {
        const keyList = Array.isArray(keys) ? keys : [keys];
        keyList.forEach((k) => delete storageData[k]);
        return Promise.resolve();
      }),
    },
  },
  runtime: {
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn(),
    },
    openOptionsPage: vi.fn(),
  },
  tabs: {
    query: vi.fn(),
    sendMessage: vi.fn(),
  },
} as unknown as typeof chrome;
