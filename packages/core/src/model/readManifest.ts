import type { ManifestDefinition } from '@eavfw/manifest';

/**
 * A manifest that comes from JSON, with the type the provider wants. Gives an empty value for
 * `apps`, `config` and `variables` when they are left out, and throws when there are no entities.
 * Call it once, outside a component.
 *
 * @example
 * ```ts
 * import json from './manifest.json';
 *
 * export const manifest = readManifest(json);
 * ```
 */
export function readManifest(json: unknown): ManifestDefinition {
  const manifest = Object(json) as Partial<ManifestDefinition>;
  const { entities } = manifest;
  if (!entities || typeof entities !== 'object') {
    throw new Error('This is not a manifest. It has no "entities".');
  }
  return { apps: {}, config: {}, variables: {}, ...manifest, entities };
}
