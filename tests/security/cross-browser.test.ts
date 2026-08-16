import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

const SRC_DIR = join(process.cwd(), 'src');
const ROOT = process.cwd();

function getAllSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllSourceFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('Cross-browser architecture', () => {
  it('does not contain browser-specific source trees', () => {
    const forbidden = ['src/chrome', 'src/edge', 'src/brave', 'src/opera', 'src/vivaldi'];
    for (const dir of forbidden) {
      expect(existsSync(join(ROOT, dir))).toBe(false);
    }
  });

  it('does not branch on browser name or userAgent', () => {
    const files = getAllSourceFiles(SRC_DIR);
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      expect(content).not.toMatch(/navigator\.userAgent/);
      expect(content).not.toMatch(/if\s*\(\s*.*\bedge\b/i);
      expect(content).not.toMatch(/if\s*\(\s*.*\bbrave\b/i);
      expect(content).not.toMatch(/if\s*\(\s*.*\bopera\b/i);
      expect(content).not.toMatch(/if\s*\(\s*.*\bvivaldi\b/i);
    }
  });

  it('provides a portable browser compatibility module', () => {
    const browserModule = readFileSync(join(SRC_DIR, 'shared/browser.ts'), 'utf-8');
    expect(browserModule).toContain('globalThis.chrome');
    expect(browserModule).toContain('storage');
    expect(browserModule).toContain('runtime');
    expect(browserModule).toContain('tabs');
  });

  it('uses browser compatibility layer for storage', () => {
    const storageModule = readFileSync(join(SRC_DIR, 'storage/storage.ts'), 'utf-8');
    expect(storageModule).toContain('@/shared/browser');
    expect(storageModule).not.toContain('chrome.storage.local');
  });
});

describe('Manifest V3 cross-browser requirements', () => {
  it('manifest config uses MV3 without update_url', () => {
    const manifest = readFileSync(join(ROOT, 'manifest.config.ts'), 'utf-8');
    expect(manifest).toContain('manifest_version: 3');
    expect(manifest).not.toContain('update_url');
  });

  it('does not request all_urls host permission', () => {
    const manifest = readFileSync(join(ROOT, 'manifest.config.ts'), 'utf-8');
    expect(manifest).not.toContain('<all_urls>');
    expect(manifest).not.toContain('*://*/*');
  });

  it('uses minimal permissions', () => {
    const manifest = readFileSync(join(ROOT, 'manifest.config.ts'), 'utf-8');
    expect(manifest).toContain("'storage'");
    expect(manifest).toContain("'activeTab'");
  });
});

describe('Service worker cross-browser behavior', () => {
  it('is event-driven without polling', () => {
    const sw = readFileSync(join(SRC_DIR, 'background/service-worker.ts'), 'utf-8');
    expect(sw).not.toContain('setInterval');
    expect(sw).toContain('onMessage');
    expect(sw).toContain('onInstalled');
  });
});

describe('Message validation', () => {
  it('validates incoming messages', () => {
    const messages = readFileSync(join(SRC_DIR, 'shared/messages.ts'), 'utf-8');
    expect(messages).toContain('isValidMessage');
    expect(messages).toContain('VALID_TYPES');
  });

  it('content script rejects invalid messages', () => {
    const content = readFileSync(join(SRC_DIR, 'content/content.ts'), 'utf-8');
    expect(content).toContain('isValidMessage');
  });

  it('service worker rejects invalid messages', () => {
    const sw = readFileSync(join(SRC_DIR, 'background/service-worker.ts'), 'utf-8');
    expect(sw).toContain('isValidMessage');
  });
});

describe('Explicit memory creation only', () => {
  it('does not auto-save memory during autofill session', () => {
    const session = readFileSync(join(SRC_DIR, 'content/session/autofill-session.ts'), 'utf-8');
    expect(session).not.toContain('SAVE_MEMORY');
    expect(session).not.toContain('saveWithConflictCheck');
    expect(session).not.toContain('writeStorage');
  });

  it('Add to Memory dialog only saves on explicit user action', () => {
    const dialog = readFileSync(join(SRC_DIR, 'popup/AddToMemoryDialog.tsx'), 'utf-8');
    expect(dialog).toContain('Save to Memory');
    expect(dialog).toContain('persistMemory');
    expect(dialog).toContain('MessageType.SAVE_MEMORY');
    const useEffectBlock = dialog.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[candidate\]\);/)?.[0] ?? '';
    expect(useEffectBlock).not.toContain('SAVE_MEMORY');
  });
});
