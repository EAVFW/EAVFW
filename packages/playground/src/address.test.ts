import { findAddress } from './address';
import { completeManifest } from './completeManifest';

const Deal = { attributes: { Name: { type: 'string', isPrimaryField: true } } };
const manifest = completeManifest({ entities: { Deal } });

it.each(['#/deal', '#/deal/deal-1', '#/deal?view=All', '#/', '', '#/dashboards/sales'])(
  'stays at %s',
  (address) => expect(findAddress(manifest, address)).toBe(address),
);

it('goes to the first list when the entity is gone', () => {
  expect(findAddress(manifest, '#/contact/contact-1')).toBe('#/deal');
});
