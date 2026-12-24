import type { ManifestDefinition } from '@eavfw/manifest';

import { EntityModel } from '../model/EntityModel';

const attribute = (logicalName: string, type: unknown, more: object = {}) => ({
  logicalName,
  displayName: logicalName,
  type,
  ...more,
});
const lookup = (logicalName: string, referenceType: string) =>
  attribute(logicalName, { type: 'lookup', referenceType });
const name = attribute('name', 'string', { isPrimaryField: true });
const id = attribute('id', 'guid', { isPrimaryKey: true });
const entity = (logicalName: string, collectionSchemaName: string, attributes: object) => ({
  logicalName,
  schemaName: logicalName,
  collectionSchemaName,
  displayName: logicalName,
  pluralName: collectionSchemaName,
  attributes: { Name: name, Id: id, ...attributes },
});

const kinds = { type: 'polylookup', referenceTypes: ['Boat', 'Crew'] };

/** A trip about a boat or its crew, in each of the ways a manifest can keep that. */
export const polyManifest = {
  entities: {
    Boat: entity('boat', 'Boats', { Harbour: lookup('harbourid', 'Harbour') }),
    Crew: entity('crew', 'Crews', {}),
    Harbour: entity('harbour', 'Harbours', { City: attribute('city', 'string') }),
    Trip: entity('trip', 'Trips', {
      Inline: attribute('inlineid', { ...kinds, inline: true }),
      Boat: lookup('boatid', 'Boat'),
      Crew: lookup('crewid', 'Crew'),
      Between: attribute('betweenid', { ...kinds, referenceType: 'Trip Between Reference' }),
      Split: attribute('splitid', { ...kinds, split: true }),
    }),
    'Trip Between Reference': entity('tripbetweenreference', 'TripBetweenReferences', {
      Boat: lookup('boatid', 'Boat'),
      Crew: lookup('crewid', 'Crew'),
    }),
    'Trip Boat Reference': entity('tripboatreference', 'TripBoatReferences', {
      Trip: lookup('tripid', 'Trip'),
      Boat: lookup('boatid', 'Boat'),
    }),
    'Trip Crew Reference': entity('tripcrewreference', 'TripCrewReferences', {
      Trip: lookup('tripid', 'Trip'),
      Crew: lookup('crewid', 'Crew'),
    }),
  },
} as unknown as ManifestDefinition;

export const polyModel = new EntityModel(polyManifest, '1033');
export const trip = polyModel.get('trip');
export const tripField = (key: string) => polyModel.field(key, trip.attributes[key]);
