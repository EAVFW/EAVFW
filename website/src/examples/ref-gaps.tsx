import type { ManifestDefinition } from '@eavfw/manifest';
import type { Extensions } from '@eavfw/core';

declare const manifest: ManifestDefinition;
declare const extensions: Extensions;

import { findGaps, knownNames } from '@eavfw/core';
import { fluentKit } from '@eavfw/ui-fluent';
import { expect, it } from 'vitest';

const ACCEPTED = [
  // Nobody has used the button since the letters moved to the server.
  'command Order/forms/Main/ribbon/PrintLetter: PrintLetter',
];

it('knows everything the manifest uses', () => {
  const gaps = findGaps(manifest, knownNames(extensions, fluentKit)).map(
    ({ kind, entityName, path, detail }) =>
      `${kind} ${[entityName, ...path].join('/')}: ${detail}`,
  );
  expect(gaps.sort()).toEqual(ACCEPTED);
});
