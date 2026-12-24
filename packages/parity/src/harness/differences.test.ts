import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

import { DIFFERENCES } from './differences';

const scenarios = join(__dirname, '../scenarios');

it('every listed difference is met by a scenario', () => {
  const source = readdirSync(scenarios)
    .map((file) => readFileSync(join(scenarios, file), 'utf8'))
    .join('\n');
  const unused = Object.keys(DIFFERENCES).filter((name) => !source.includes(`'${name}'`));
  expect(unused).toEqual([]);
});
