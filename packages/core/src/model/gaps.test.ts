import type { EntityDefinition, ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { knownNames } from '../extensions';
import type { Extensions } from '../extensions';
import { polyManifest } from '../fields/testPoly';
import { testAppManifest } from '../testAppManifest';
import { findGaps, getPageGaps } from './gaps';
import type { Gap } from './gaps';
import { testManifest } from './testManifest';

const known = knownNames({ controls: { Stars: () => null } }, { iconNames: ['add'] });
const place = { tab: 'T', column: 'C', section: 'S' };

const manifest = {
  dashboards: { Overview: {} },
  entities: {
    Car: {
      logicalName: 'car',
      attributes: {
        Name: { logicalName: 'name', type: 'string', isPrimaryField: true, iconName: 'Unknown' },
        Shape: { logicalName: 'shape', type: 'polygon' },
        Owner: { logicalName: 'ownerid', type: { type: 'lookup', split: true } },
        Speed: { logicalName: 'speed', type: { type: 'integer', maximum: 130 } },
        Mail: { logicalName: 'mail', type: { type: 'string', maxLength: 50, format: 'email' } },
        Mood: { logicalName: 'mood', type: { type: 'string', format: 'smiley' } },
      },
      wizards: { Import: { triggers: { onNew: {} } } },
      views: {
        All: {
          columns: { Name: { iconName: 'add' }, Shape: {}, Nothing: {} },
          ribbon: { export: {}, new: { visible: false } },
        },
      },
      forms: {
        Main: {
          type: 'Main',
          layout: {
            tabs: { T: { columns: { C: { sections: { S: {}, X: { control: 'Map' } } } } } },
          },
          columns: {
            Name: { ...place, control: 'Stars' },
            Shape: { ...place, control: 'Drawing' },
            Speed: { ...place, visible: '@isLate()' },
            Owner: { ...place, section: 'Elsewhere' },
          },
        },
      },
    },
  },
} as unknown as ManifestDefinition;

const gaps = findGaps(manifest, known);
const toText = ({ kind, path, detail }: Gap) => `${kind} ${[...path, detail].join('/')}`;

describe('findGaps', () => {
  it('finds each kind, with its place', () => {
    expect(gaps.map(toText).sort()).toEqual(
      [
        'icon attributes/Name/Unknown',
        'attributeType attributes/Shape/polygon',
        'attributeType attributes/Owner/lookup',
        'lookupOption attributes/Owner/split',
        'fieldOption attributes/Mood/format',
        'control forms/Main/layout/tabs/T/columns/C/sections/X/Map',
        'control forms/Main/columns/Shape/Drawing',
        'expression forms/Main/columns/Speed/visible',
        'fieldPlacement forms/Main/columns/Owner/not in the layout',
        'viewColumn views/All/columns/Shape/Shape',
        'viewColumn views/All/columns/Nothing/Nothing',
        'command views/All/ribbon/export/export',
        'wizard wizards/Import/triggers/onNew',
        'dashboard dashboards/Overview/Overview',
      ].sort(),
    );
  });

  it('finds nothing in a manifest the core handles', () => {
    expect(findGaps(testAppManifest, known)).toEqual([]);
  });

  it('accepts a lookup of several kinds when it is known where they are kept', () => {
    const find = (entities: object) =>
      findGaps({ entities } as unknown as ManifestDefinition, known).map(toText);
    expect(find(polyManifest.entities)).toEqual([]);
    const { Trip } = polyManifest.entities;
    expect(find({ Trip }).sort()).toEqual([
      'attributeType attributes/Between/polylookup',
      'attributeType attributes/Boat/lookup',
      'attributeType attributes/Crew/lookup',
      'attributeType attributes/Inline/polylookup',
      'attributeType attributes/Split/polylookup',
    ]);
  });

  it('reports only expressions that cannot be worked out', () => {
    expect(findGaps(testManifest, known).map(toText)).toEqual([
      'expression forms/Main/columns/Description/visible',
    ]);
    const f = () => true;
    expect(findGaps(testManifest, knownNames({ functions: { f } }, { iconNames: [] }))).toEqual([]);
    const withFunction = knownNames(
      { functions: { isLate: () => true }, controls: { Stars: () => null } },
      { iconNames: ['add'] },
    );
    expect(findGaps(manifest, withFunction).map(toText)).not.toContain(
      'expression forms/Main/columns/Speed/visible',
    );
  });

  it('finds what a command fills in and the entity does not have', () => {
    const actions = { Fill: { type: 'UpdateRecord', inputs: { data: { name: 'x', nam: 'y' } } } };
    const ribbon = { Finish: { workflow: { actions } } };
    const { Task } = testAppManifest.entities;
    const layout = { tabs: { MORE: { ribbon } } };
    const forms = { Main: { ...Task.forms?.Main, columns: {}, layout, ribbon } };
    const entities = { ...testAppManifest.entities, Task: { ...Task, forms } };
    const app = { ...testAppManifest, entities } as unknown as ManifestDefinition;
    const find = (commands: Extensions['commands']) =>
      findGaps(app, knownNames({ commands }, { iconNames: [] })).filter(
        ({ kind }) => kind === 'command',
      );
    expect(find({}).map(toText)).toEqual([
      'command forms/Main/ribbon/Finish/nam',
      'command forms/Main/layout/tabs/MORE/ribbon/Finish/nam',
    ]);
    expect(find({ Finish: () => null })).toEqual([]);
  });

  it('finds the icon of a command nobody has drawn', () => {
    const send = { iconProps: { iconName: 'Send' }, workflow: 'SendMail' };
    const views = { All: { columns: {}, ribbon: { send } } };
    const Car = { ...manifest.entities.Car, attributes: {}, forms: {}, wizards: {}, views };
    const find = (extensions: Extensions) =>
      findGaps(
        { entities: { Car } } as unknown as ManifestDefinition,
        knownNames(extensions, { iconNames: ['add'] }),
      ).map(toText);
    expect(find({})).toEqual(['icon views/All/ribbon/send/Send']);
    expect(find({ icons: { Send: () => null } })).toEqual([]);
  });

  it('knows what the app has registered', () => {
    const nothing = () => null;
    const extensions = { commands: { export: nothing }, panels: { Map: nothing } };
    const found = findGaps(manifest, knownNames(extensions, { iconNames: ['add'] })).map(toText);
    expect(found.filter((text) => /export|Map/.test(text))).toEqual([]);
  });
});

it('reports a view only when nothing draws it, and knows its pages', () => {
  const views = { All: { type: 'Board', control: 'Map', paging: { pageSize: 5 } } };
  const Car = { ...manifest.entities.Car, views } as EntityDefinition;
  const find = (extensions: Extensions) =>
    findGaps({ entities: { Car } } as unknown as ManifestDefinition, {
      ...known,
      ...knownNames(extensions, { iconNames: [] }),
    })
      .map(toText)
      .filter((text) => text.includes('views/'));
  const nothing = () => null;
  expect(find({})).toEqual(['control views/All/Map', 'control views/All/Board']);
  expect(find({ views: { Board: nothing, Map: nothing } })).toEqual([]);
});

it('finds fields in columns inside a section, and functions of a form nobody has', () => {
  const inner = { A: { sections: { B: {} } } };
  const sections = { S: { columns: inner } };
  const Main = {
    type: 'Main',
    scripts: { preSave: { any: 'check' }, onInit: { any: 'greet' }, onLeave: { any: 'wave' } },
    layout: { tabs: { T: { columns: { C: { sections } } } } },
    columns: { Name: { tab: 'T', column: 'A', section: 'B' } },
  };
  const Car = { ...manifest.entities.Car, attributes: { Name: { type: 'string' } } };
  const entities = { Car: { ...Car, views: {}, wizards: {}, forms: { Main } } };
  const find = (extensions: Extensions) =>
    findGaps(
      { entities } as unknown as ManifestDefinition,
      knownNames(extensions, { iconNames: [] }),
    ).map(toText);
  expect(find({})).toEqual([
    'command forms/Main/scripts/preSave/check',
    'command forms/Main/scripts/onInit/greet',
    'command forms/Main/scripts/onLeave',
  ]);
  const app = { checks: { check: () => null }, scripts: { greet: () => undefined } };
  expect(find(app)).toEqual(['command forms/Main/scripts/onLeave']);
});

it('reports rules and start values that cannot be worked out', () => {
  const validation = {
    known: { type: 'warning', isValid: "@equal(formvalue('name'), 'A')" },
    unknown: { type: 'warning', isValid: '@isLate()' },
  };
  const Name = { logicalName: 'name', type: 'string', default: '@isLate()', validation };
  const entities = { Car: { logicalName: 'car', attributes: { Name } } };
  expect(findGaps({ entities } as unknown as ManifestDefinition, known).map(toText)).toEqual([
    'expression attributes/Name/default',
    'expression attributes/Name/validation/unknown/isValid',
  ]);
});

it('reports a dashboard until the app has a panel for it', () => {
  const dashboards = { Overview: {}, Sales: { control: 'Chart' } };
  const find = (panels: string[]) =>
    findGaps({ entities: {}, dashboards } as unknown as ManifestDefinition, {
      ...known,
      panels,
    }).map(({ detail }) => detail);
  expect(find([])).toEqual(['Overview', 'Sales']);
  expect(find(['Overview', 'Chart'])).toEqual([]);
});

it('names what a user could miss on one page', () => {
  expect(getPageGaps(gaps, 'car', ['views', 'All'])).toEqual(['export', 'Shape', 'Nothing']);
  expect(getPageGaps(gaps, 'car', ['forms', 'Main'])).toContain('Speed: visible');
  expect(getPageGaps(gaps, 'car', ['forms', 'Main']).join()).not.toContain('Owner');
  expect(getPageGaps(gaps, 'boat', ['forms', 'Main'])).toEqual([]);
});
