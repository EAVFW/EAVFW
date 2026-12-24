import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

import { DIFFERENCES, TESTED_IN_NEW_UI_ALONE } from './differences';

const scenarios = join(__dirname, '../scenarios');

it('every listed difference is met by a scenario', () => {
  const source = readdirSync(scenarios)
    .map((file) => readFileSync(join(scenarios, file), 'utf8'))
    .join('\n');
  const unused = Object.keys(DIFFERENCES).filter((name) => !source.includes(`'${name}'`));
  expect(unused).toEqual([]);
});

it('what is tested in the new UI alone has its tests', () => {
  const core = join(__dirname, '../../../core');
  const missing = Object.keys(TESTED_IN_NEW_UI_ALONE).filter(
    (file) => !existsSync(join(core, file)),
  );
  expect(missing).toEqual([]);
});
