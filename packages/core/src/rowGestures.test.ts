import { expect, it } from 'vitest';

import {
  checkGesture,
  clickGesture,
  listGesture,
  moveGesture,
  rowAfterKey,
  spaceGesture,
} from './rowGestures';

const none = { metaKey: false, ctrlKey: false, shiftKey: false };
const ctrl = { ...none, ctrlKey: true };
const shift = { ...none, shiftKey: true };
const rows = ['a', 'b', 'c'];

it('reads a click on a row', () => {
  expect(clickGesture(none, 'a')).toEqual({ kind: 'only', id: 'a' });
  expect(clickGesture({ ...none, metaKey: true }, 'a')).toEqual({ kind: 'toggle', id: 'a' });
  expect(clickGesture(shift, 'a')).toEqual({ kind: 'range', id: 'a' });
  expect(clickGesture({ ...ctrl, shiftKey: true }, 'a')).toEqual({ kind: 'addRange', id: 'a' });
});

it('reads a click on a checkbox: with Shift as on the row, otherwise on and off', () => {
  expect(checkGesture(none, 'a')).toEqual({ kind: 'toggle', id: 'a' });
  expect(checkGesture(ctrl, 'a')).toEqual({ kind: 'toggle', id: 'a' });
  expect(checkGesture(shift, 'a')).toEqual({ kind: 'range', id: 'a' });
});

it('moves between the rows and stops at the ends', () => {
  const from = (rowId: string) =>
    ['ArrowDown', 'ArrowUp', 'Home', 'End', 'x'].map((key) => rowAfterKey(key, rowId, rows, null));
  expect(from('a')).toEqual(['b', 'a', 'a', 'c', null]);
  expect(from('c')).toEqual(['c', 'b', 'a', 'c', null]);
});

it('moves a page at a time, no further than the ends, where the kit wants it', () => {
  const pages = (rowId: string, pageRows: number | null) =>
    ['PageDown', 'PageUp'].map((key) => rowAfterKey(key, rowId, rows, pageRows));
  expect(pages('a', 2)).toEqual(['c', 'a']);
  expect(pages('b', 2)).toEqual(['c', 'a']);
  expect(pages('b', null)).toEqual([null, null]);
});

it('selects on a plain move only where the kit wants it', () => {
  expect(moveGesture(none, 'b', 'select')).toEqual({ kind: 'only', id: 'b' });
  expect(moveGesture(none, 'b', 'focus')).toEqual({ kind: 'anchor', id: 'b' });
});

it.each(['select', 'focus'] as const)('extends with Shift and only moves with Ctrl: %s', (keys) => {
  expect(moveGesture(shift, 'b', keys)).toEqual({ kind: 'range', id: 'b' });
  expect(moveGesture(ctrl, 'b', keys)).toEqual({ kind: 'anchor', id: 'b' });
  expect(moveGesture({ ...ctrl, shiftKey: true }, 'b', keys)).toEqual({ kind: 'anchor', id: 'b' });
});

it('lets Space do what a click does, or turn the row on and off', () => {
  expect(spaceGesture(none, 'b', 'select')).toEqual({ kind: 'only', id: 'b' });
  expect(spaceGesture(ctrl, 'b', 'select')).toEqual({ kind: 'toggle', id: 'b' });
  expect(spaceGesture(none, 'b', 'focus')).toEqual({ kind: 'toggle', id: 'b' });
});

it('selects all and clears, but leaves Escape alone when nothing is selected', () => {
  expect(listGesture({ ...ctrl, key: 'A' }, false)).toEqual({ kind: 'all' });
  expect(listGesture({ ...none, key: 'a' }, false)).toBeNull();
  expect(listGesture({ ...none, key: 'Escape' }, true)).toEqual({ kind: 'clear' });
  expect(listGesture({ ...none, key: 'Escape' }, false)).toBeNull();
});
