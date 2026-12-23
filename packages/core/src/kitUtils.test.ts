import { describe, expect, it } from 'vitest';

import { clickGesture, fromDateInput, isPlainClick, keyGesture, toDateInput } from './kitUtils';

const none = { metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

describe('clicks and keys', () => {
  it('leaves modified and middle clicks to the browser', () => {
    expect(isPlainClick({ ...none, button: 0 })).toBe(true);
    expect(isPlainClick({ ...none, button: 1 })).toBe(false);
    expect(isPlainClick({ ...none, button: 0, ctrlKey: true })).toBe(false);
  });

  it('reads a click on a row', () => {
    expect(clickGesture(none, 'a')).toEqual({ kind: 'only', id: 'a' });
    expect(clickGesture({ ...none, metaKey: true }, 'a')).toEqual({ kind: 'toggle', id: 'a' });
    expect(clickGesture({ ...none, shiftKey: true }, 'a')).toEqual({ kind: 'range', id: 'a' });
  });

  it('reads a key on a row', () => {
    expect(keyGesture({ ...none, key: ' ' }, 'a')).toEqual({ kind: 'toggle', id: 'a' });
    expect(keyGesture({ ...none, key: 'A', ctrlKey: true }, 'a')).toEqual({ kind: 'all' });
    expect(keyGesture({ ...none, key: 'Escape' }, 'a')).toEqual({ kind: 'clear' });
    expect(keyGesture({ ...none, key: 'a' }, 'a')).toBeNull();
  });
});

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
