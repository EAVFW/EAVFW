import { findGaps, knownNames, readManifest } from '@eavfw/core';
import { fluentKit } from '@eavfw/ui-fluent';

import { extensions } from './crmExtensions';

/** Each is a name the manifest uses and nobody has added. */
export function findMissing(manifestJson: unknown): string[] {
  const gaps = findGaps(readManifest(manifestJson), knownNames(extensions, fluentKit));
  return gaps.map(({ kind, entityName, path, detail }) =>
    [kind, entityName, ...path, detail].join(' '),
  );
}
