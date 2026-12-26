import { Linter } from 'eslint';
import type { ESLint } from 'eslint';
import { expect, it } from 'vitest';

import plugin from './index.cjs';

const recommended = (plugin as ESLint.Plugin).configs?.recommended as Linter.Config[];
const run = (code: string, filename: string) =>
  new Linter().verify(code, recommended, filename).map(({ ruleId }) => ruleId);

it('reads TypeScript, and has every rule of the package on', () => {
  expect(run('export const Page = (props: { a?: string }) => <p>{props.a!}</p>;', 'a.tsx')).toEqual(
    [],
  );
  const rules = recommended.flatMap((config) => Object.keys(config.rules ?? {}));
  for (const name of Object.keys(plugin.rules)) expect(rules).toContain(`@eavfw/${name}`);
});

it('checks hooks in a component, and not in the configuration of a tool', () => {
  const code = 'function Page(a) { if (a) useOneOfEach(); }';
  expect(run(code, 'src/Page.jsx')).toEqual(['react-hooks/rules-of-hooks']);
  expect(run(code, 'next.config.js')).toEqual([]);
});
