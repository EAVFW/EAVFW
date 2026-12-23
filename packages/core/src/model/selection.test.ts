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
  expect(after({ kind: 'range', id: 'c' })).toEqual(['c']);
});

it('starts over when the start of the range has left the page', () => {
  expect(applyGesture({ ids: ['x'], anchorId: 'x' }, { kind: 'range', id: 'b' }, rows).ids).toEqual(
    ['b'],
  );
});
