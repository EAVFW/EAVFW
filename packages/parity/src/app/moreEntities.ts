import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

import { attribute, attributes, defineEntity, lookup, place, tab } from './defineEntity';
import type { EntityEntry, Settings } from './defineEntity';
import { manifest } from './manifest';
import { makeTables } from './tables';

export const withEntities = (entities: Record<string, EntityEntry>): ManifestDefinition => ({
  ...manifest,
  entities: { ...manifest.entities, ...entities },
});

const KINDS = ['Customer', 'Order'];

/** `about`, and what keeps it: the note itself, a record between, or a table for each kind. */
type Storage = 'inline' | 'between' | 'split';

const makeAbout = (storage: Storage, more: Settings) =>
  attribute(
    'About',
    {
      type: 'polylookup',
      name: 'Note About Reference',
      referenceTypes: KINDS,
      ...(storage === 'between' ? { referenceType: 'Note About Reference' } : { [storage]: true }),
      ...more,
    },
    { schemaName: 'AboutId', logicalName: 'aboutid' },
  );

const toKinds = () => KINDS.map((kind) => lookup(kind, kind));

const KEPT_IN: Record<Storage, Record<string, EntityEntry>> = {
  inline: {},
  between: {
    'Note About Reference': defineEntity('Note About Reference', 'Note About References', {
      attributes: attributes(...toKinds()),
    }),
  },
  split: Object.fromEntries(
    KINDS.map((kind) => [
      `Note ${kind} Reference`,
      defineEntity(`Note ${kind} Reference`, `Note ${kind} References`, {
        attributes: attributes(lookup('Note', 'Note'), lookup(kind, kind)),
      }),
    ]),
  ),
};

const NOTE_ROWS: Record<Storage, Record<string, object[]>> = {
  inline: {
    Notes: [
      { id: 'n1', name: 'Call back', customerid: 'c1', aboutid: 'c1' },
      { id: 'n2', name: 'Order more', orderid: 'o2', aboutid: 'o2' },
    ],
  },
  between: {
    Notes: [
      { id: 'n1', name: 'Call back', aboutid: 'b1' },
      { id: 'n2', name: 'Order more', aboutid: 'b2' },
    ],
    NoteAboutReferences: [
      { id: 'b1', name: 'Birch Bikes', customerid: 'c1' },
      { id: 'b2', name: 'Brake pads', orderid: 'o2' },
    ],
  },
  split: {
    Notes: [
      { id: 'n1', name: 'Call back' },
      { id: 'n2', name: 'Order more' },
    ],
    NoteCustomerReferences: [{ id: 's1', noteid: 'n1', customerid: 'c1' }],
    NoteOrderReferences: [{ id: 's2', noteid: 'n2', orderid: 'o2' }],
  },
};

/** Notes, about a customer or an order. */
export const makeNotes = (storage: Storage, more: Settings = {}) => ({
  manifest: withEntities({
    Note: defineEntity('Note', 'Notes', {
      attributes: attributes(makeAbout(storage, more), ...(storage === 'inline' ? toKinds() : [])),
      views: { All: { columns: { Name: {}, About: {} } } },
      forms: {
        Main: {
          type: 'Main',
          name: 'Main',
          layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
          columns: { Name: place('GENERAL'), About: place('GENERAL') },
        },
      },
    }),
    ...KEPT_IN[storage],
  }),
  tables: { ...makeTables(), ...NOTE_ROWS[storage] } as Record<string, IRecord[]>,
});

export const withNotes = makeNotes('inline');
