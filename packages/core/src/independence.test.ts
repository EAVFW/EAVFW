import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const packages = join(__dirname, '../..');
const kits = readdirSync(packages).filter((name) => name.startsWith('ui-'));
const newPackages = ['core', 'apps-adapter', ...kits, 'kit-contract', 'showcase', 'parity'];

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !['node_modules', 'dist'].includes(entry.name))
    .flatMap((entry) =>
      entry.isDirectory() ? filesIn(join(dir, entry.name)) : [join(dir, entry.name)],
    );
}

const IMPORT = /(?:from|import|require\(|import\()\s*['"]([^'"]+)['"]/g;

/** What a package imports from other packages, leaving its tests, their helpers and build setup out. */
function importsOf(name: string): string[] {
  const names = filesIn(join(packages, name))
    .filter((file) => /\.tsx?$/.test(file) && !/(\.(test|config)|\/test[A-Z]\w*)\.tsx?$/.test(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(IMPORT)].map((m) => m[1]))
    .filter((imported) => !imported.startsWith('.'));
  return [...new Set(names)].sort();
}

const packageOf = (imported: string): string =>
  imported
    .split('/')
    .slice(0, imported.startsWith('@') ? 2 : 1)
    .join('/');

/** A second UI library is only possible while these hold. */
describe('package boundaries', () => {
  it('core depends on no UI library, router or form library', () => {
    expect(importsOf('core')).toEqual(['@eavfw/manifest', 'dompurify', 'react', 'swr']);
  });

  it('the adapter for old registrations knows no router and no kit', () => {
    const names = importsOf('apps-adapter');
    expect(names.filter((n) => /^next|@eavfw\/ui-/.test(n))).toEqual([]);
  });

  it('manifest stays free of UI libraries', () => {
    const names = importsOf('manifest');
    expect(names.filter((n) => /fluentui|rjsf|^next|@eavfw\/(apps|forms)/.test(n))).toEqual([]);
  });

  it.each(kits)('%s takes nothing but the contract from EAVFW', (kit) => {
    const names = importsOf(kit).filter((n) => n.startsWith('@eavfw/'));
    expect(names).toEqual(['@eavfw/core/kit']);
  });

  it.each(kits)('%s uses no router, form library or Fluent v8', (kit) => {
    const old = /^next|rjsf|^@fluentui\/(react$|react\/|react-nav-preview|.*v8)/;
    expect(importsOf(kit).filter((n) => old.test(n))).toEqual([]);
  });

  it('only the Fluent kit uses Fluent', () => {
    for (const kit of kits.filter((name) => name !== 'ui-fluent')) {
      expect(
        importsOf(kit).filter((n) => n.includes('fluentui')),
        kit,
      ).toEqual([]);
    }
  });

  it('the shared contract tests know no kit', () => {
    const names = importsOf('kit-contract');
    expect(names.filter((n) => /@eavfw\/ui-|fluentui|radix/.test(n))).toEqual([]);
  });

  it.each(newPackages)('%s declares what it imports', (name) => {
    const { dependencies, peerDependencies } = JSON.parse(
      readFileSync(join(packages, name, 'package.json'), 'utf8'),
    );
    const declared = Object.keys({ ...dependencies, ...peerDependencies });
    expect(
      [...new Set(importsOf(name).map(packageOf))].filter((n) => !declared.includes(n)),
    ).toEqual([]);
  });

  it.each(kits)('%s runs the contract tests', (kit) => {
    const file = join(packages, kit, 'src/contract.browser.test.tsx');
    expect(existsSync(file) && readFileSync(file, 'utf8')).toMatch(/^describeKit\(/m);
  });
});
