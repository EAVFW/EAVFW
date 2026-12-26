import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { getManifest } from './manifest.cjs';

const entity = (logicalName?: string) => ({ entities: { Deal: { logicalName, attributes: {} } } });

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'eavfw-'));
});
afterEach(() => rmSync(root, { recursive: true }));

function write(path: string, json: unknown) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, `\uFEFF${JSON.stringify(json)}`);
  return full;
}

const read = (manifest?: string) =>
  getManifest({
    cwd: root,
    filename: join(root, 'apps/Crm.Portal/src/Page.tsx'),
    settings: { eavfw: { manifest } },
  });

it('finds the manifest in the solution above the file, and reads it again when it is new', () => {
  const path = write('src/Crm.Models/obj/manifest.g.json', entity('deal'));
  expect(read().names?.findEntity('deal')).toBeDefined();
  writeFileSync(path, JSON.stringify(entity('offer')));
  utimesSync(path, new Date(), new Date(Date.now() + 5000));
  expect(read().names?.findEntity('offer')).toBeDefined();
});

it('says why there are no names', () => {
  write('src/Crm.Models/manifest.json', entity());
  expect(read('src/Crm.Models/manifest.json').problem).toContain('it has no logical names');
  write('src/Crm.Models/obj/manifest.g.json', entity('deal'));
  write('src/Shop.Models/obj/manifest.g.json', entity('deal'));
  expect(read().problem).toBe('there is more than one manifest.g.json');
});
