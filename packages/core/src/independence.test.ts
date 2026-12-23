import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const packages = join(__dirname, '../..');

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesIn(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

function importsOf(dir: string): string[] {
  return filesIn(dir)
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
    .flatMap((file) => {
      const source = readFileSync(file, 'utf8');
      return [...source.matchAll(/(?:from|import|require\()\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
    })
    .filter((name) => !name.startsWith('.'));
}

/** A second UI library is only possible while these hold. */
describe('package boundaries', () => {
  it('core depends on no UI library, router or form library', () => {
    expect([...new Set(importsOf(join(packages, 'core/src')))].sort()).toEqual([
      '@eavfw/manifest',
      'react',
      'swr',
    ]);
  });

  it('manifest stays free of UI libraries', () => {
    const names = importsOf(join(packages, 'manifest/src'));
    expect(names.filter((n) => /fluentui|rjsf|^next|@eavfw\/(apps|forms)/.test(n))).toEqual([]);
  });

  it('the shadcn kit never reaches Fluent or @eavfw/apps', () => {
    const names = importsOf(join(packages, 'ui-shadcn/src'));
    expect(names.filter((n) => /fluentui|rjsf|@eavfw\/(?!core$)/.test(n))).toEqual([]);
  });
});
