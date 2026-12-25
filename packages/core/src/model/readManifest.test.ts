import type { RibbonViewInfo } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { readManifest } from './readManifest';

/** As the guide writes them. The type check is the test. */
const ribbon: RibbonViewInfo = {
  new: { roles: { allowed: ['Manager'] } },
  accept: {
    text: 'Accept',
    data: { order: 1 },
    locale: { '1030': { text: 'Godkend' } },
    workflow: { actions: { store: { type: 'SaveForm' } } },
  },
  receipt: { text: 'Send receipt', workflow: 'SendReceipt' },
};

const entity = {
  logicalName: 'order',
  schemaName: 'Order',
  collectionSchemaName: 'Orders',
  displayName: 'Order',
  pluralName: 'Orders',
  attributes: {},
  forms: { Main: { type: 'Main', columns: {}, ribbon } },
};

it('takes what an import of JSON gives, without a cast', () => {
  const json = { entities: { Order: entity }, apps: { Sales: { title: 'Sales' } } };
  expect(readManifest(json)).toEqual({ ...json, config: {}, variables: {} });
});

it.each([undefined, null, '<html>', [], { apps: {} }, { entities: null }])(
  'says that %j is not a manifest',
  (json) => expect(() => readManifest(json)).toThrow('has no "entities"'),
);
