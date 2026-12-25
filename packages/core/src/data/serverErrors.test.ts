import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { EntityModel } from '../model/EntityModel';
import { danishModel } from '../model/testManifest';
import { mapServerErrors } from './serverErrors';

const attribute = (logicalName: string, displayName: string, type: unknown = 'string') => ({
  logicalName,
  schemaName: logicalName,
  displayName,
  type,
});

const entity = (logicalName: string, attributes: object, rest: object = {}) => ({
  logicalName,
  collectionSchemaName: `${logicalName}s`,
  attributes,
  ...rest,
});

/** A car is a vehicle with an owner, who lives in a town. */
const model = new EntityModel(
  {
    entities: {
      Vehicle: entity('vehicle', { Plate: attribute('plate', 'Number plate') }),
      Car: entity(
        'car',
        { Owner: attribute('ownerid', 'Owner', { type: 'lookup', referenceType: 'Person' }) },
        { TPT: 'Vehicle' },
      ),
      Person: entity('person', {
        Name: attribute('name', 'Full name'),
        Town: attribute('townid', 'Home town', { type: 'lookup', referenceType: 'Town' }),
      }),
      Town: entity('town', { Name: attribute('name', 'Town name') }),
    },
  } as unknown as ManifestDefinition,
  '1033',
);
const inCar = (values: object, collection: string, name?: string) =>
  mapServerErrors(model, 'car', { ...values }, [
    { Error: 'Is wrong', EntityCollectionSchemaName: collection, AttributeSchemaName: name },
  ]);

describe('mapServerErrors', () => {
  it('translates and attaches errors to their field', () => {
    const errors = mapServerErrors(danishModel, 'permission', {}, [
      { Code: 'err-max', ErrorArgs: [5], AttributeSchemaName: 'Name' },
      { Error: 'No access' },
    ]);
    expect(errors).toEqual({ fields: { name: ['Højst 5 tegn'] }, general: ['No access'] });
  });

  it('puts an error about the base entity at the inherited field', () => {
    expect(inCar({}, 'vehicles', 'plate').fields).toEqual({ plate: ['Is wrong'] });
    expect(inCar({}, 'cars', 'plate').fields).toEqual({ plate: ['Is wrong'] });
  });

  it('puts an error in a new record at its lookup, with the name of the field', () => {
    const owner = { name: 'A', town: { name: 'B' } };
    expect(inCar({ owner }, 'persons', 'name').fields).toEqual({
      ownerid: ['Full name: Is wrong'],
    });
    expect(inCar({ owner }, 'towns', 'name').fields).toEqual({
      ownerid: ['Home town: Town name: Is wrong'],
    });
    expect(inCar({ owner }, 'persons').fields).toEqual({ ownerid: ['Is wrong'] });
  });

  it('leaves an error about something else to the record as a whole', () => {
    const saved = { owner: { id: 'p1', name: 'A' } };
    expect(inCar(saved, 'persons', 'name')).toEqual({ fields: {}, general: ['Is wrong'] });
    expect(inCar({}, 'boats', 'plate')).toEqual({ fields: {}, general: ['Is wrong'] });
  });
});
