import { Linter } from 'eslint';
import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';

import plugin from './index.cjs';

const MANIFEST = fileURLToPath(new URL('./testManifest.json', import.meta.url));

interface Options {
  /** A path, or null for none in the settings. */
  manifest?: string | null;
  options?: unknown[];
}

/** The messages one rule gives for the code, with the parser and the settings of an app. */
export function runRule(
  rule: string,
  code: string,
  { manifest = MANIFEST, options = [] }: Options = {},
) {
  const [, recommended] = (plugin as ESLint.Plugin).configs?.recommended as Linter.Config[];
  const config: Linter.Config = {
    ...recommended,
    rules: { [`@eavfw/${rule}`]: ['error', ...options] },
    settings: { eavfw: { manifest: manifest ?? undefined } },
  };
  return new Linter().verify(code, [config], 'Page.tsx').map(({ message }) => message);
}
