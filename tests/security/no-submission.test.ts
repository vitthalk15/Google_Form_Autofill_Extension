import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import {
  verifyNoSubmissionCode,
  SUBMISSION_FORBIDDEN,
} from '@/shared/security-guard';

const SRC_DIR = join(process.cwd(), 'src');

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

describe('Security - No Submission', () => {
  it('confirms submission is forbidden by policy', () => {
    expect(SUBMISSION_FORBIDDEN).toBe(true);
    expect(verifyNoSubmissionCode()).toBe(true);
  });

  it('never calls form.submit() in source code', () => {
    const files = getAllSourceFiles(SRC_DIR);
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      expect(content).not.toMatch(/\.submit\s*\(/);
      expect(content).not.toMatch(/requestSubmit\s*\(/);
    }
  });

  it('never programmatically clicks submit buttons', () => {
    const files = getAllSourceFiles(SRC_DIR);
    for (const file of files) {
      const content = readFileSync(file, 'utf-8');
      const hasSubmitClick =
        /click\s*\(.*submit/i.test(content) ||
        /\.click\s*\(\).*submit/i.test(content);
      if (file.includes('security-guard')) continue;
      expect(hasSubmitClick).toBe(false);
    }
  });

  it('has no submitting session state', () => {
    const typesFile = readFileSync(join(SRC_DIR, 'shared/types.ts'), 'utf-8');
    expect(typesFile).not.toContain("'submitting'");
  });

  it('content script does not autofill on load', () => {
    const content = readFileSync(join(SRC_DIR, 'content/content.ts'), 'utf-8');
    const topLevel = content.split('function handleAutofillRequest')[0] ?? '';
    expect(topLevel).not.toContain('new AutofillSession(');
    expect(content).not.toContain('DOMContentLoaded');
    expect(content).toContain('AUTOFILL_REQUEST');
  });

  it('autofill session has no submit state', () => {
    const session = readFileSync(join(SRC_DIR, 'content/session/autofill-session.ts'), 'utf-8');
    expect(session).not.toContain('submit');
    expect(session).not.toContain('requestSubmit');
  });
});

describe('Explicit activation', () => {
  it('content script only activates on AUTOFILL_REQUEST', () => {
    const content = readFileSync(join(SRC_DIR, 'content/content.ts'), 'utf-8');
    expect(content).toContain('MessageType.AUTOFILL_REQUEST');
    expect(content).not.toMatch(/DOMContentLoaded.*parse/);
    expect(content).not.toMatch(/window\.onload.*parse/);
  });
});

describe('Cancel support', () => {
  it('autofill session supports cancellation', () => {
    const session = readFileSync(join(SRC_DIR, 'content/session/autofill-session.ts'), 'utf-8');
    expect(session).toContain('cancel()');
    expect(session).toContain('cancelled');
    expect(session).toContain('cleanup()');
  });
});

describe('No background scanning', () => {
  it('does not use setInterval for form scanning in content script', () => {
    const content = readFileSync(join(SRC_DIR, 'content/content.ts'), 'utf-8');
    expect(content).not.toContain('setInterval');
  });

  it('MutationObserver only created during active session', () => {
    const session = readFileSync(join(SRC_DIR, 'content/session/autofill-session.ts'), 'utf-8');
    expect(session).toContain('MutationObserver');
    expect(session).toContain('disconnect()');
  });
});
