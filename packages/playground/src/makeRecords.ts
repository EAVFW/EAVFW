import { EntityModel } from '@eavfw/core';
import type { FieldModel } from '@eavfw/core';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

export type Tables = Record<string, IRecord[]>;

const COUNT = 9;
const DAY = 24 * 60 * 60 * 1000;
const START = Date.UTC(2027, 0, 11, 9);

const COMPANIES = ['Fjord Shipping', 'Nordlys Energy', 'Birch & Co', 'Havblik Hotels'];
const PEOPLE = ['Mikkel Lund', 'Sofie Dahl', 'Anders Berg', 'Karen Holm', 'Jens Vang'];
const WORK = ['Fleet renewal', 'Annual service', 'New booking system', 'Site survey', 'Pilot'];
const TOWNS = ['Aarhus', 'Bergen', 'Malmö', 'Odense'];

const NAMES: Array<[RegExp, string[]]> = [
  [/compan|account|customer|supplier/i, COMPANIES],
  [/contact|person|user|member|employee|patient|candidate/i, PEOPLE],
];

/** Words that fit the name of the attribute, when it is one we know. */
const WORDS: Array<[RegExp, (index: number) => string]> = [
  [/mail/i, (index) => `${PEOPLE[index % PEOPLE.length].split(' ')[0].toLowerCase()}@example.test`],
  [/phone|mobile/i, (index) => `+45 00 00 00 ${10 + index}`],
  [/city|town|location/i, (index) => TOWNS[index % TOWNS.length]],
  [/site|web|url/i, () => 'https://example.test'],
];

const pick = (words: string[], index: number): string =>
  index < words.length
    ? words[index]
    : `${words[index % words.length]} ${Math.floor(index / words.length) + 1}`;

function makeName(entityName: string, index: number): string {
  const [, words] = NAMES.find(([pattern]) => pattern.test(entityName)) ?? [null, WORK];
  return pick(words, index);
}

function makeValue(field: FieldModel, index: number): unknown {
  const { kind, logicalName, options } = field;
  const [, makeWord] = WORDS.find(([pattern]) => pattern.test(logicalName)) ?? [null, null];
  switch (kind) {
    case 'integer':
      return index * 3 + 2;
    case 'decimal':
      return (index * 7 + 5) * 1250;
    case 'boolean':
      return index % 3 === 0;
    case 'choice':
      return options[index % options.length]?.value ?? null;
    case 'date':
      return new Date(START + index * 9 * DAY).toISOString().slice(0, 10);
    case 'text':
      return makeWord?.(index) ?? null;
    default:
      return null;
  }
}

/**
 * Invented records for every entity. Those in `earlier` keep what has been written in them, and get
 * a value for an attribute that is new.
 */
export function makeRecords(manifest: ManifestDefinition, earlier: Tables = {}): Tables {
  const model = new EntityModel(manifest, '1033');
  const tables: Tables = {};
  for (const entity of model.entities) {
    const { collectionSchemaName, logicalName } = entity;
    const fields = Object.entries(model.attributes(entity)).map(([key, attribute]) =>
      model.field(key, attribute),
    );
    const lookups = fields.filter((field) => field.lookupEntity);
    const make = (index: number): IRecord => {
      const time = new Date(START - index * DAY).toISOString();
      const values = fields.map((field) => {
        if (field.lookupEntity) {
          const target = model.get(field.lookupEntity).logicalName;
          // Two lookups do not walk in step, so that no pair of them comes twice.
          const step = lookups.indexOf(field) * Math.floor(index / 4);
          return [field.logicalName, `${target}-${((index + step) % 4) + 1}`];
        }
        if (field.attribute.isPrimaryField)
          return [field.logicalName, makeName(logicalName, index)];
        return [field.logicalName, makeValue(field, index)];
      });
      const own = { id: `${logicalName}-${index + 1}`, createdon: time, modifiedon: time };
      return { ...Object.fromEntries(values), ...own } as IRecord;
    };
    const known = earlier[collectionSchemaName];
    tables[collectionSchemaName] = known
      ? known.map((record, index) => ({ ...make(index), ...record }))
      : Array.from({ length: COUNT }, (_, index) => make(index));
  }
  return tables;
}
