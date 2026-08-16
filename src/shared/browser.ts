/**
 * Chromium extension API compatibility layer.
 *
 * Form Memory Autofill targets Chromium-based browsers that support Manifest V3:
 * Chrome, Microsoft Edge, Brave, Opera, Vivaldi, and compatible derivatives.
 *
 * These browsers expose the standard `chrome.*` namespace for extension APIs.
 * We intentionally do NOT branch on browser name or userAgent.
 *
 * If a future API incompatibility is discovered, handle it here without
 * creating separate browser-specific source trees.
 */

function getChromiumExtensionApi(): typeof chrome {
  const api = globalThis.chrome;
  if (!api) {
    throw new Error('Chromium extension APIs are unavailable in this context');
  }
  return api;
}

/** Shared Chromium extension API root (portable across supported browsers). */
export const browser = getChromiumExtensionApi();

/** Local-only persistent storage (`chrome.storage.local`). */
export const storage = browser.storage;

/** Extension messaging and lifecycle (`chrome.runtime`). */
export const runtime = browser.runtime;

/** Tab queries and content-script messaging (`chrome.tabs`). */
export const tabs = browser.tabs;

export type BrowserStorageLocal = typeof storage.local;
export type BrowserRuntime = typeof runtime;
export type BrowserTabs = typeof tabs;

/**
 * APIs used by this extension (audit reference):
 *
 * | API                         | Used in                                      |
 * |-----------------------------|----------------------------------------------|
 * | chrome.storage.local        | storage/storage.ts                           |
 * | chrome.runtime.sendMessage  | content, popup, options, AddToMemoryDialog   |
 * | chrome.runtime.onMessage    | content, background, popup                   |
 * | chrome.runtime.onInstalled  | background/service-worker.ts                 |
 * | chrome.runtime.openOptionsPage | popup/App.tsx                             |
 * | chrome.tabs.query           | popup/App.tsx, AddToMemoryDialog.tsx         |
 * | chrome.tabs.sendMessage     | popup/App.tsx, AddToMemoryDialog.tsx         |
 */
