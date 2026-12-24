import { describe, expect, it } from 'vitest';

import { fromDateInput, toDateInput } from './dateInput';

describe('dates', () => {
  it('keeps a plain date as it is', () => {
    expect(toDateInput('2026-01-02T00:00:00Z', false)).toBe('2026-01-02');
    expect(fromDateInput('2026-01-02', false)).toBe('2026-01-02');
  });

  it('gives the same moment back when time is included', () => {
    const stored = '2026-01-02T10:30:00.000Z';
    expect(fromDateInput(toDateInput(stored, true), true)).toBe(stored);
  });

  it('writes a year with four digits, also while it is typed', () => {
    const typed = new Date('2026-01-02T10:30');
    typed.setFullYear(2);
    expect(toDateInput(typed.toISOString(), true)).toMatch(/^0002-01-02T/);
  });

  it('shows nothing for an empty or broken value', () => {
    expect(toDateInput(null, true)).toBe('');
    expect(toDateInput('soon', true)).toBe('');
    expect(fromDateInput('', true)).toBeNull();
  });
});
