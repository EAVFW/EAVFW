import { describe, expect, it } from 'vitest';

import { RefusedFilter, toPredicate } from './odataFilter';
import type { Row, StrictKind } from './odataFilter';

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

it.each([
  ['size gt 3', false],
  ['size le 3', true],
  ['size in (1, 3)', true],
  ["name in ('Ida','O''Hara') and size lt 3", false],
])('%s', (filter, expected) => {
  expect(toPredicate(filter)(row)).toBe(expected);
});

describe('what the server is strict about', () => {
  const kinds: Record<string, StrictKind> = {
    status: 'choice',
    id: 'id',
    ownerid: 'id',
    'owner/id': 'id',
    'parts/personid': 'id',
  };
  const read = (filter: string) => () => toPredicate(filter, (path) => kinds[path]);

  it.each([
    'status eq 1 or status ne 2',
    'status eq null',
    'ownerid eq p1 and id ne null',
    "contains(owner/name,'a')",
    'parts/any(ref: ref/personid eq p1)',
  ])('%s', (filter) => {
    expect(read(filter)).not.toThrow();
  });

  it.each([
    'status lt 2',
    'status ge 1',
    'status in (0, 1)',
    "contains(status,'1')",
    "ownerid eq 'p1'",
    "ownerid eq ''",
    "size eq 3 and (name eq 'a' or owner/id ne 'p1')",
    "id in ('p1')",
    "contains(id,'p')",
    "parts/any(ref: ref/personid eq 'p1')",
  ])('refuses %s', (filter) => {
    expect(read(filter)).toThrow(RefusedFilter);
  });
});
