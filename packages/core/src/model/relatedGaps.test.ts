import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { knownNames } from '../extensions';
import { EntityModel } from './EntityModel';
import { findRelatedForms } from './formModel';
import { findGaps, getDefaultListGaps, getRelatedGaps } from './gaps';

const known = knownNames({}, { iconNames: [] });
const form = (more: object = {}) => ({ Main: { type: 'Main', ...more } });
const lookup = (logicalName: string, type: object) => ({
  logicalName,
  type: { type: 'lookup', ...type },
});

const manifest = {
  entities: {
    Vehicle: {
      logicalName: 'vehicle',
      forms: form(),
      attributes: {
        Id: { logicalName: 'id', type: 'guid', isPrimaryKey: true },
        Shape: { logicalName: 'shape', type: 'polygon' },
      },
    },
    Car: {
      logicalName: 'car',
      TPT: 'Vehicle',
      forms: form(),
      attributes: { Engine: { logicalName: 'engine', type: 'drawing' } },
    },
    Trip: {
      logicalName: 'trip',
      pluralName: 'Trips',
      attributes: {
        Vehicle: lookup('vehicleid', {
          referenceType: 'Vehicle',
          filter: 'a eq 1',
          forms: form({ ribbon: { delete: { disabled: '@f()' } } }),
        }),
        Parts: lookup('partid', { split: true, referenceTypes: ['Car', 'Boat'], forms: form() }),
        Lost: lookup('lostid', { referenceType: 'Nothing', forms: form() }),
      },
    },
  },
} as unknown as ManifestDefinition;

const model = new EntityModel(manifest, '1033');
const gaps = findGaps(manifest, known);

describe('getRelatedGaps', () => {
  it('finds the command where the lookup has it', () => {
    expect(gaps).toContainEqual({
      kind: 'expression',
      entityName: 'trip',
      path: ['attributes', 'Vehicle', 'forms', 'Main', 'ribbon', 'delete'],
      detail: 'disabled',
    });
  });

  it('names it on the form that has the list, also of an entity that extends the target', () => {
    expect(getRelatedGaps(model, gaps, 'vehicle', 'Main')).toEqual(['Trips: delete: disabled']);
    expect(getRelatedGaps(model, gaps, 'car', 'Main')).toEqual([
      'Trips: delete: disabled',
      'Trips: split',
    ]);
    expect(getRelatedGaps(model, gaps, 'car', 'Other')).toEqual([]);
  });

  it('leaves out a lookup that points at nothing', () => {
    const lists = findRelatedForms(model, model.get('vehicle'), 'Main');
    expect(lists.map((list) => list.attributeKey)).toEqual(['Vehicle']);
  });
});

describe('getDefaultListGaps', () => {
  it('names what a list without a view leaves out, the inherited included', () => {
    expect(getDefaultListGaps(model, 'car')).toEqual(['Shape', 'Engine']);
  });

  it('says nothing about an entity with views, also when the user may see none of them', () => {
    const { Vehicle } = manifest.entities;
    const entities = { ...manifest.entities, Vehicle: { ...Vehicle, views: { All: {} } } };
    const withView = new EntityModel({ ...manifest, entities } as ManifestDefinition, '1033');
    expect(getDefaultListGaps(withView, 'vehicle')).toEqual([]);
  });
});
