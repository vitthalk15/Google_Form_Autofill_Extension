import { describe, it, expect } from 'vitest';
import { deriveDisplayKey, deriveCanonicalKeyFromDisplayKey } from '@/nlp/display-key';

describe('deriveDisplayKey', () => {
  it('derives Full Name from full name question', () => {
    expect(deriveDisplayKey('What is your Full Name?')).toBe('Full Name');
  });

  it('derives Current Address from residential address question', () => {
    expect(deriveDisplayKey('What is your current residential address?')).toBe('Current Address');
  });

  it('derives GitHub from GitHub profile question', () => {
    expect(deriveDisplayKey('Please provide your GitHub profile.')).toBe('GitHub');
  });

  it('derives canonical key from display key', () => {
    expect(deriveCanonicalKeyFromDisplayKey('Current Address')).toBe('current_address');
    expect(deriveCanonicalKeyFromDisplayKey('GitHub')).toBe('github');
  });
});
