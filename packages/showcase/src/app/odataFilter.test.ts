import { expect, it } from 'vitest';

import { toPredicate } from './odataFilter';
import type { Row } from './odataFilter';

const row = {
  id: 'r1',
  name: "O'Hara",
  size: 3,
  owner: { id: 'p1', name: 'Ida' },
  parts: [{ id: 'x', personid: 'p1' }],
} as unknown as Row;

it.each([
  ['', true],
  ["contains(name,'o''h')", true],
  ["owner/name eq 'ida' and size ge 4", false],
  ["owner/name eq 'ida' and (size ge 4 or size lt 4)", true],
  ["(size eq 1) or (owner/name eq 'x' or name ne null)", true],
  ['parts/any(ref: ref/personid eq p1)', true],
  ['parts/any(ref: ref/personid eq p2)', false],
  ['missing eq null', true],
])('%s', (filter, expected) => {
  expect(toPredicate(filter)(row)).toBe(expected);
});
