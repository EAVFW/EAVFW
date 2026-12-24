import { describe, expect, it } from 'vitest';

import { knownNames, mergeExtensions } from './extensions';
import type { Extensions, RefineForm } from './extensions';

const nothing = () => null;
const other = () => null;

describe('mergeExtensions', () => {
  it('keeps what each has, and lets the last one win', () => {
    const merged = mergeExtensions(
      { controls: { A: nothing, B: nothing }, functions: { f: () => 1 } },
      { controls: { B: other }, panels: { P: nothing } },
    );
    expect(merged.controls).toEqual({ A: nothing, B: other });
    expect(Object.keys(merged.functions ?? {})).toEqual(['f']);
    expect(Object.keys(merged.panels ?? {})).toEqual(['P']);
    expect(merged.refineForm).toBeUndefined();
  });

  it('lets each change the form in turn', () => {
    const add =
      (text: string): RefineForm =>
      (form) => ({ ...form, title: `${String((form as { title?: string }).title ?? '')}${text}` });
    const { refineForm } = mergeExtensions({ refineForm: add('a') }, {}, { refineForm: add('b') });
    const form = {} as Parameters<RefineForm>[0];
    const context = { entityName: 'task', formName: 'Main', values: {} };
    expect(refineForm?.(form, context)).toEqual({ title: 'ab' });
    const { refineListQuery } = mergeExtensions(
      { refineListQuery: (query) => ({ ...query, $top: 5 }) },
      { refineListQuery: ({ $top, ...query }) => ({ ...query, $skip: $top }) },
    );
    expect(refineListQuery?.({}, { entityName: 'task', viewName: null })).toEqual({ $skip: 5 });
  });
});

it('knownNames lists what the app and the kit can handle', () => {
  const extensions: Extensions = { controls: { A: nothing }, commands: { export: nothing } };
  expect(knownNames(extensions, { iconNames: ['add'] })).toEqual({
    controls: ['PercentageControl', 'ChoicesControl', 'A'],
    cells: [],
    panels: [],
    views: [],
    commands: ['export'],
    checks: [],
    scripts: [],
    functions: [],
    icons: ['add'],
  });
});
