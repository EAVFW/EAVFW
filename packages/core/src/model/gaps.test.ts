import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { testAppManifest } from '../testAppManifest';
import { findGaps, getPageGaps } from './gaps';
import type { Gap } from './gaps';
import { testManifest } from './testManifest';

const known = { controls: ['Stars'], icons: ['add'] };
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
      },
      wizards: { Import: {} },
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
            Speed: { ...place, visible: '@equals(1, 2)' },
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
        'fieldOption attributes/Speed/maximum',
        'control forms/Main/layout/tabs/T/columns/C/sections/X/Map',
        'control forms/Main/columns/Shape/Drawing',
        'expression forms/Main/columns/Speed/visible',
        'fieldPlacement forms/Main/columns/Owner/not in the layout',
        'viewColumn views/All/columns/Shape/Shape',
        'viewColumn views/All/columns/Nothing/Nothing',
        'command views/All/ribbon/export/export',
        'wizard wizards/Import/Import',
        'dashboard dashboards/Overview/Overview',
      ].sort(),
    );
  });

  it('finds nothing in a manifest the core handles', () => {
    expect(findGaps(testAppManifest, known)).toEqual([]);
  });

  it('accepts one dialog form named by a lookup, and reports a choice between several', () => {
    const withForms = (forms: object) => ({
      entities: {
        Car: {
          logicalName: 'car',
          attributes: { Owner: { logicalName: 'ownerid', type: { type: 'lookup', forms } } },
        },
      },
    });
    const find = (forms: object) =>
      findGaps(withForms(forms) as unknown as ManifestDefinition, known).map(toText);
    const quick = { type: 'Modal' };
    expect(find({ Quick: quick })).toEqual([]);
    expect(find({ Quick: quick, Full: quick })).toEqual(['lookupOption attributes/Owner/forms']);
  });

  it('reports expressions instead of ignoring them', () => {
    expect(findGaps(testManifest, known).map(toText)).toEqual([
      'expression forms/Main/columns/Description/visible',
    ]);
  });
});

it('names what a user could miss on one page', () => {
  expect(getPageGaps(gaps, 'car', ['views', 'All'])).toEqual(['export', 'Shape', 'Nothing']);
  expect(getPageGaps(gaps, 'car', ['forms', 'Main'])).toContain('Speed: visible');
  expect(getPageGaps(gaps, 'boat', ['forms', 'Main'])).toEqual([]);
});
