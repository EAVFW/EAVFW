import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import * as core from './index';

const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8');

/** The names in the first column of the tables under a heading. */
function readNames(heading: string): string[] {
  const [, section = ''] = read('README.md').split(`## ${heading}\n`);
  return section
    .split(/^## /m)[0]
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .flatMap((line) => [...line.split('|')[1].matchAll(/`(\w+)`/g)].map(([, name]) => name));
}

describe('what an app can import', () => {
  it('is all in the table of the README, and nothing else is', () => {
    expect(readNames('All you can import').sort()).toEqual(Object.keys(core).sort());
  });

  it('is named one by one', () => {
    expect(read('src/index.ts')).not.toMatch(/^export \*/m);
  });
});
