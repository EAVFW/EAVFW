import { EntityModel } from '@eavfw/core';

import { completeManifest } from './completeManifest';
import { makeRecords } from './makeRecords';

const attributes = {
  Name: { type: 'string', isPrimaryField: true },
  'Main Contact': { type: { type: 'lookup', referenceType: 'Contact' } },
};
const short = {
  entities: {
    'Big Deal': { attributes },
    Contact: { attributes: { Name: { type: 'string', isPrimaryField: true } } },
  },
};

describe('completeManifest', () => {
  const { entities } = completeManifest(short);

  it('gives names as the manifest tool does', () => {
    const deal = entities['Big Deal'];
    expect(deal).toMatchObject({ logicalName: 'bigdeal', collectionSchemaName: 'BigDeals' });
    expect(deal.attributes['Main Contact']).toMatchObject({
      schemaName: 'MainContactId',
      logicalName: 'maincontactid',
    });
  });

  it('adds a view and a form only where there are none', () => {
    const views = { Mine: { title: 'Mine', columns: { Name: {} } } };
    const own = completeManifest({ entities: { Contact: { ...short.entities.Contact, views } } });
    expect(Object.keys(own.entities.Contact.views ?? {})).toEqual(['Mine']);
    expect(Object.keys(entities.Contact.views ?? {})).toEqual(['All']);
  });

  it('says what is wrong with a lookup', () => {
    const { 'Big Deal': deal } = short.entities;
    expect(() => completeManifest({ entities: { Deal: deal } })).toThrow(
      'Deal: Main Contact points at Contact, which is not an entity',
    );
  });
});

describe('makeRecords', () => {
  it('points lookups at records that are there', () => {
    const manifest = completeManifest(short);
    const tables = makeRecords(manifest);
    const ids = tables.Contacts.map(({ id }) => id);
    expect(tables.BigDeals.every((deal) => ids.includes(String(deal.maincontactid)))).toBe(true);
  });

  it('keeps what has been written when the manifest changes', () => {
    const earlier = { Contacts: [{ id: 'contact-1', name: 'Written' }] };
    const manifest = completeManifest(short);
    expect(makeRecords(manifest, earlier as never).Contacts).toMatchObject([{ name: 'Written' }]);
    expect(new EntityModel(manifest, '1033').entities).toHaveLength(2);
  });
});
