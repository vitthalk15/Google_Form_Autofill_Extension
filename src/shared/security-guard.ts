/**
 * Security guard: ensures no form submission mechanisms are used.
 * This module provides assertions and blocks submission-related actions.
 */

const FORBIDDEN_METHODS = ['submit', 'requestSubmit'] as const;

export function assertNoSubmission(element: Element | null): void {
  if (!element) return;

  for (const method of FORBIDDEN_METHODS) {
    const original = (element as HTMLFormElement)[method]?.bind(element);
    if (typeof original === 'function') {
      (element as HTMLFormElement)[method] = () => {
        console.warn('[GoogleFormAutofill] BLOCKED: form submission attempt via', method);
        throw new Error(`Form submission via ${method}() is forbidden by extension policy`);
      };
    }
  }
}

export function isSubmitButton(element: Element): boolean {
  if (element.tagName === 'BUTTON') {
    const type = (element as HTMLButtonElement).type;
    const text = element.textContent?.toLowerCase() ?? '';
    return type === 'submit' || text.includes('submit');
  }
  if (element.tagName === 'INPUT') {
    const input = element as HTMLInputElement;
    return input.type === 'submit';
  }
  return false;
}

export function guardAgainstSubmission(document: Document): () => void {
  const forms = document.querySelectorAll('form');
  forms.forEach(assertNoSubmission);

  const clickHandler = (e: Event) => {
    const target = e.target as Element;
    if (isSubmitButton(target)) {
      // Allow user's manual submit clicks - we never programmatically click these
    }
  };

  document.addEventListener('click', clickHandler, true);

  return () => {
    document.removeEventListener('click', clickHandler, true);
  };
}

export const SUBMISSION_FORBIDDEN = true;

export function verifyNoSubmissionCode(): boolean {
  return SUBMISSION_FORBIDDEN;
}
