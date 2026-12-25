import { expect, it } from 'vitest';

import type { SelectionGesture } from '../kit';
import { applyGesture, NO_SELECTION } from './selection';

const rows = ['a', 'b', 'c', 'd'];
const after = (...gestures: SelectionGesture[]) =>
  gestures.reduce((selection, gesture) => applyGesture(selection, gesture, rows), NO_SELECTION).ids;

it('selects one, more, a range, all and none', () => {
  expect(after({ kind: 'only', id: 'a' }, { kind: 'only', id: 'b' })).toEqual(['b']);
  expect(after({ kind: 'only', id: 'a' }, { kind: 'toggle', id: 'c' })).toEqual(['a', 'c']);
  expect(after({ kind: 'toggle', id: 'a' }, { kind: 'toggle', id: 'a' })).toEqual([]);
  expect(after({ kind: 'all' })).toEqual(rows);
  expect(after({ kind: 'all' }, { kind: 'clear' })).toEqual([]);
});

it('keeps the start of a range, in both directions', () => {
  expect(after({ kind: 'only', id: 'b' }, { kind: 'range', id: 'd' })).toEqual(['b', 'c', 'd']);
  expect(
    after({ kind: 'only', id: 'b' }, { kind: 'range', id: 'd' }, { kind: 'range', id: 'a' }),
  ).toEqual(['a', 'b']);
});

it('adds a range to what is selected, and starts the next one at the same row', () => {
  const added = [
    { kind: 'only', id: 'a' } as const,
    { kind: 'toggle', id: 'c' } as const,
    { kind: 'addRange', id: 'd' } as const,
  ];
  expect(after(...added)).toEqual(['a', 'c', 'd']);
  expect(after(...added, { kind: 'range', id: 'b' })).toEqual(['b', 'c']);
});

it('starts a range at the first row when nothing has been chosen', () => {
  expect(after({ kind: 'range', id: 'c' })).toEqual(['a', 'b', 'c']);
});

it('moves the start of a range without changing the selection', () => {
  const moved = [{ kind: 'only', id: 'a' } as const, { kind: 'anchor', id: 'c' } as const];
  expect(after(...moved)).toEqual(['a']);
  expect(after(...moved, { kind: 'range', id: 'd' })).toEqual(['c', 'd']);
});

it('remembers the start of a range when the selection is cleared', () => {
  expect(after({ kind: 'only', id: 'c' }, { kind: 'clear' }, { kind: 'range', id: 'd' })).toEqual([
    'c',
    'd',
  ]);
});

it('starts over when the start of the range has left the page', () => {
  expect(applyGesture({ ids: ['x'], anchorId: 'x' }, { kind: 'range', id: 'b' }, rows).ids).toEqual(
    ['b'],
  );
});
