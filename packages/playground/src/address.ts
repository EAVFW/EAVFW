import type { ManifestDefinition } from '@eavfw/manifest';

/** Places in the app that are not an entity. */
const OTHER = ['', 'apps', 'dashboards'];

/** The address, or the list of the first entity when it is of an entity the manifest does not have. */
export function findAddress({ entities }: ManifestDefinition, address: string): string {
  const [name = ''] = address.replace(/^#?\/?/, '').split(/[/?]/);
  const names = Object.values(entities).map(({ logicalName }) => logicalName.toLowerCase());
  const isThere = OTHER.includes(name) || names.includes(decodeURIComponent(name).toLowerCase());
  return isThere ? address : `#/${names[0]}`;
}
