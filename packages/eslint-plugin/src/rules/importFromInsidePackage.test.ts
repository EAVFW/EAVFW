import { expect, it } from 'vitest';

import { runRule } from '../testRule';

const run = (code: string) => runRule('import-from-inside-package', code);

it.each([
  "import { useEav } from '@eavfw/core/src/EavProvider';",
  "import type { A } from '@eavfw/core/src/types';",
  "export * from '@eavfw/core/src/model';",
  "export { a } from '@eavfw/core/src/model';",
  "const page = lazy(() => import('@eavfw/core/src/Page'));",
  "const core = require('@eavfw/core/src/Page');",
  "type A = import('@eavfw/core/src/types').A;",
  "import { a } from '../node_modules/@eavfw/core/src/types';",
])('says where to import from: %s', (code) => {
  expect(run(code)).toEqual([
    expect.stringMatching(/^Import from '@eavfw\/core' or '@eavfw\/core\/kit', not from '.*src\//),
  ]);
});

it('names the package that was asked for', () => {
  expect(run("import { table } from '@eavfw/ui-shadcn/src/table';")).toEqual([
    expect.stringContaining("Import from '@eavfw/ui-shadcn', not from"),
  ]);
});

it.each([
  "import { useEav } from '@eavfw/core';",
  "import type { UiKit } from '@eavfw/core/kit';",
  "import '@eavfw/ui-shadcn/styles.css';",
  "const preset = require('@eavfw/ui-shadcn/tailwind-preset.cjs');",
  "import { describeKit } from '@eavfw/kit-contract/describeKit';",
  "import { a } from './src/a';",
  "import { a } from 'other/src/a';",
])('leaves what a package shares: %s', (code) => {
  expect(run(code)).toEqual([]);
});
