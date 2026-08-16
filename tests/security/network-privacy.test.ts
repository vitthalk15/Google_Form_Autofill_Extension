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

const NETWORK_PATTERNS = [
  { name: 'fetch(', pattern: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
  { name: 'WebSocket', pattern: /\bWebSocket\b/ },
  { name: 'axios', pattern: /\baxios\b/ },
  { name: 'eval(', pattern: /\beval\s*\(/ },
  { name: 'new Function(', pattern: /new\s+Function\s*\(/ },
];

const ALLOWED_URL_PATTERNS = [
  /docs\.google\.com\/forms/, // host_permissions + content script matches only
  /https:\/\/docs\.google\.com/, // manifest host_permissions
];

describe('Network and privacy audit (src/)', () => {
  it('contains no fetch, XHR, WebSocket, or axios in extension source', () => {
    const files = getAllSourceFiles(SRC_DIR);
    const violations: string[] = [];

    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      for (const { name, pattern } of NETWORK_PATTERNS) {
        if (pattern.test(content)) {
          violations.push(`${file}: ${name}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('contains no remote http/https URLs except Google Forms host permissions', () => {
    const files = getAllSourceFiles(SRC_DIR);
    const urlPattern = /https?:\/\/[^\s'"]+/g;
    const violations: string[] = [];

    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      const urls = content.match(urlPattern) ?? [];
      for (const url of urls) {
        const allowed = ALLOWED_URL_PATTERNS.some((p) => p.test(url));
        if (!allowed) {
          violations.push(`${file}: ${url}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('does not load remote scripts or CDN assets', () => {
    const files = getAllSourceFiles(SRC_DIR);
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      expect(content).not.toMatch(/cdn\.jsdelivr\.net/);
      expect(content).not.toMatch(/unpkg\.com/);
      expect(content).not.toMatch(/googleapis\.com\/js/);
      expect(content).not.toMatch(/createElement\s*\(\s*['"]script['"]\s*\)/);
    }
  });
});

describe('Production build privacy checks', () => {
  it('dist/manifest.json has no update_url when built', () => {
    const manifestPath = join(ROOT, 'dist/manifest.json');
    if (!existsSync(manifestPath)) return; // skip if not built yet
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    expect(manifest.update_url).toBeUndefined();
    expect(manifest.manifest_version).toBe(3);
  });
});

describe('Local-only storage', () => {
  it('uses chrome.storage.local via browser compatibility layer', () => {
    const browserModule = readFileSync(join(SRC_DIR, 'shared/browser.ts'), 'utf-8');
    expect(browserModule).toContain('chrome.storage.local');
    expect(browserModule).not.toContain('chrome.storage.sync');
    expect(browserModule).not.toContain('indexedDB');
  });
});
