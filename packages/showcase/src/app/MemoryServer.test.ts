import { beforeAll, describe, expect, it, vi } from 'vitest';

import { MemoryServer } from './MemoryServer';
import { sampleManifest } from './sampleManifest';
import { makeSampleTables } from './sampleTables';

/** The status of the answer to a list with a filter. */
async function ask(collection: string, filter: string): Promise<number> {
  const server = new MemoryServer(sampleManifest, makeSampleTables());
  const query = `$filter=${encodeURIComponent(filter)}`;
  return (await server.fetch(`/api/entities/${collection}?${query}`)).status;
}

describe('MemoryServer', () => {
  beforeAll(() => {
    vi.stubGlobal('window', { location: { origin: 'https://app.test' } });
    return () => vi.unstubAllGlobals();
  });

  it.each([
    ['Loans', 'status eq 1 or status ne 2'],
    ['Loans', 'bookid eq b1 and borrower/id ne null'],
    ['Loans', "contains(book/author/name,'a')"],
    ['Loans', 'bookid eq null'],
  ])('answers %s with %s', async (collection, filter) => {
    expect(await ask(collection, filter)).toBe(200);
  });

  it.each([
    ['Loans', 'status lt 2'],
    ['Loans', 'status in (0, 1)'],
    ['Loans', "bookid eq 'b1'"],
    ['Loans', "book/author/id eq ''"],
    ['Books', "contains(id,'b')"],
  ])('does not answer %s with %s, as the server', async (collection, filter) => {
    expect(await ask(collection, filter)).toBe(500);
  });
});
