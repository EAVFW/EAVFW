import { describe, expect, it } from 'vitest';

import { fitColumns } from './columnWidths';

const keys = (count: number) => Array.from({ length: count }, (_, index) => `c${index}`);
const widths = (available: number, count: number, resized = {}) =>
  fitColumns(available, keys(count), resized).map(({ width }) => width);

describe('fitColumns', () => {
  it('gives the first columns the room that is left', () => {
    // As measured in the demo app, with the navigation open and folded.
    expect(widths(853, 9)).toEqual([170, 170, 170, 83, 52, 52, 52, 52, 52]);
    expect(widths(1149, 9)).toEqual([170, 170, 170, 170, 170, 143, 52, 52, 52]);
  });

  it('leaves out columns from the end when there is no room', () => {
    expect(widths(294, 9)).toEqual([86, 52, 52, 52, 52]);
    expect(widths(20, 3)).toEqual([52]);
  });

  it('keeps a width the user chose', () => {
    expect(widths(500, 3, { c0: 300 })).toEqual([300, 148, 52]);
    expect(widths(200, 3, { c0: 300 })).toEqual([300, 52, 52]);
  });

  it('starts wide before the room is known', () => {
    expect(fitColumns(null, ['a'], {})).toEqual([{ key: 'a', width: 170 }]);
  });
});
