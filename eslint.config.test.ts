import { ESLint } from 'eslint';
import { describe, expect, it, vi } from 'vitest';

const eslint = new ESLint();

async function rulesBrokenBy(code: string, filePath: string): Promise<Array<string | null>> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.severity === 2).map((m) => m.ruleId);
}

const CORE = 'packages/core/src/components/Sample.tsx';
const KIT = 'packages/ui-fluent/src/Sample.tsx';
const syntax = 'no-restricted-syntax';
const lines = (count: number) => 'void 0;\n'.repeat(count);

/** One bad sample for each rule in ADR-0007. */
const samples: Array<[name: string, rule: string, file: string, code: string]> = [
  [
    'a hook in a condition',
    'react-hooks/rules-of-hooks',
    CORE,
    "import { useState } from 'react';\nexport function useIt(a: boolean) { if (a) useState(0); }",
  ],
  [
    'a missing dependency',
    'react-hooks/exhaustive-deps',
    CORE,
    "import { useEffect } from 'react';\nexport function useIt(a: () => void) { useEffect(() => { a(); }, []); }",
  ],
  [
    'a timer',
    'no-restricted-globals',
    CORE,
    'export const wait = (go: () => void) => setTimeout(go, 1);',
  ],
  [
    'a timer on window',
    'no-restricted-properties',
    KIT,
    'export const wait = (go: () => void) => window.setTimeout(go, 1);',
  ],
  [
    'an event bus',
    'no-restricted-globals',
    CORE,
    "export const event = () => new CustomEvent('saved');",
  ],
  ['a log', 'no-console', CORE, "export const log = () => console.error('no');"],
  [
    'a long file',
    'max-lines',
    CORE,
    Array.from({ length: 401 }, (_, i) => `export const a${i} = ${i};`).join('\n'),
  ],
  ['a long function', 'max-lines-per-function', CORE, `export function long() {\n${lines(120)}}`],
  [
    'a complex function',
    'complexity',
    CORE,
    `export const pick = (n: number) => ${Array.from({ length: 21 }, (_, i) => `n === ${i} ? ${i} : `).join('')}0;`,
  ],
  ['module state', syntax, CORE, 'let count = 0;\nexport const next = () => ++count;'],
  [
    'exported module state',
    syntax,
    KIT,
    'export let count = 0;\nexport const next = () => ++count;',
  ],
  ['a side effect', syntax, KIT, "document.title = 'no';\nexport const a = 1;"],
  [
    'a style in the core',
    syntax,
    CORE,
    'export const A = ({ kit }: { kit: any }) => <kit.Stack style={{}} />;',
  ],
  ['an element in the core', syntax, CORE, 'export const A = () => <div role="main" />;'],
  [
    'asking which kit it is',
    syntax,
    CORE,
    "export const f = (kit: { name: string }) => kit.name === 'fluent';",
  ],
  ['a hex colour in a kit', syntax, KIT, "export const red = '#ff0000';"],
  [
    'a colour in a template',
    syntax,
    KIT,
    'export const red = (a: number) => `rgba(255, 0, 0, ${a})`;',
  ],
  ['any', '@typescript-eslint/no-explicit-any', CORE, 'export const f = (a: any): unknown => a;'],
  [
    'a non-null assertion',
    '@typescript-eslint/no-non-null-assertion',
    CORE,
    'export const f = (a?: string): string => a!;',
  ],
  ['@ts-ignore', '@typescript-eslint/ban-ts-comment', CORE, '// @ts-ignore\nexport const a = 1;'],
  ['unused code', '@typescript-eslint/no-unused-vars', CORE, 'const a = 1;\nexport const b = 2;'],
  ['a default export', syntax, KIT, 'export default 1;'],
];

// The first test loads the whole configuration.
vi.setConfig({ testTimeout: 30_000 });

describe('rules for the new packages', () => {
  it.each(samples)('stops %s', async (_name, rule, file, code) => {
    expect(await rulesBrokenBy(code, file)).toContain(rule);
  });

  it('applies to every new package', async () => {
    for (const name of ['core', 'ui-fluent', 'ui-shadcn', 'kit-contract', 'showcase']) {
      const broken = await rulesBrokenBy(
        'let a = 0;\nexport const b = () => ++a;',
        `packages/${name}/src/a.ts`,
      );
      expect(broken, name).toContain(syntax);
    }
  });

  it('allows what the rules mean to allow', async () => {
    const fine = [
      [CORE, 'export const P = () => <div role="tabpanel" id="a" />;'],
      [
        KIT,
        "'use client';\nimport { createContext } from 'react';\nexport const Context = createContext(null);",
      ],
      ['packages/ui-fluent/src/metrics.ts', "export const link = '#0078d4';"],
      [
        'packages/core/src/data/timers.ts',
        'export const wait = (go: () => void) => setTimeout(go, 1);',
      ],
      ['packages/showcase/vite.config.ts', 'export default {};'],
      ['packages/eslint-plugin/src/a.cjs', "module.exports = { b: require('./b.cjs') };"],
      ['packages/core/src/a.test.ts', "import { it } from 'vitest';\nit('runs', () => {});"],
    ];
    for (const [file, code] of fine) expect(await rulesBrokenBy(code, file), file).toEqual([]);
  });
});
