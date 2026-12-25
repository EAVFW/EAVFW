import { describe, expect, it } from 'vitest';

import { fromDateInput, isPlaceholderOnly, toDateInput } from './dateInput';
import type { DateFieldProps } from './kit';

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
    expect(fromDateInput('275760-12-31T10:00', true)).toBeNull();
  });
});

it('leaves a date to its placeholder only when nothing can be filled in', () => {
  const field = { value: null, readOnly: true, placeholder: 'Later' } as DateFieldProps;
  expect(isPlaceholderOnly(field)).toBe(true);
  expect(isPlaceholderOnly({ ...field, readOnly: false })).toBe(false);
  expect(isPlaceholderOnly({ ...field, value: '2026-01-02' })).toBe(false);
  expect(isPlaceholderOnly({ ...field, placeholder: null })).toBe(false);
});
