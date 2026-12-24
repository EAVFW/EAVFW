import { EntityModel, getNavigationName } from '@eavfw/core';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

type Row = IRecord & Record<string, unknown>;
type Tables = Record<string, IRecord[]>;

const CLAUSE =
  /contains\(([\w/]+), ?'((?:[^']|'')*)'\)|([\w/]+) (eq|ne|ge|lt) (?:'((?:[^']|'')*)'|([^\s()]+))/g;

const reply = (status: number, body: unknown = {}): Response =>
  new Response(JSON.stringify(body), { status });

/** `author/name` reads the name of the expanded author. */
const read = (row: Row, path: string): unknown =>
  path.split('/').reduce<unknown>((value, name) => (value as Row | null | undefined)?.[name], row);

/** Compares as OData does: dates as moments, the rest as text without regard to case. */
function compare(value: unknown, wanted: string): number {
  if (typeof value === 'number') return value - Number(wanted);
  const text = String(value);
  if (/^\d{4}-\d\d-\d\d/.test(text)) return Date.parse(text) - Date.parse(wanted);
  return text.localeCompare(wanted, 'da', { sensitivity: 'accent' });
}

function isMatch(row: Row, [, inName, inText, name, operator, text, word]: RegExpMatchArray) {
  const unquote = (quoted: string) => quoted.replace(/''/g, "'");
  if (inName) {
    const value = String(read(row, inName) ?? '').toLowerCase();
    return value.includes(unquote(inText).toLowerCase());
  }
  const value = read(row, name) ?? null;
  if (word === 'null') return (value === null) === (operator === 'eq');
  if (value === null) return operator === 'ne';
  const order = compare(value, text === undefined ? word : unquote(text));
  return { eq: order === 0, ne: order !== 0, ge: order >= 0, lt: order < 0 }[operator];
}

/** Answers what core asks for: all the filters it writes, sorting, paging and saving. */
export class MemoryServer {
  private readonly model: EntityModel;

  constructor(
    manifest: ManifestDefinition,
    private readonly tables: Tables,
  ) {
    this.model = new EntityModel(manifest, '1030');
  }

  readonly fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input), window.location.origin);
    const [collection, , id] = url.pathname
      .split('/entities/')[1]
      .split('/')
      .map(decodeURIComponent);
    const table = (this.tables[collection] ??= []);
    const row = table.find((candidate) => candidate.id === id);
    const values = init?.body ? JSON.parse(String(init.body)) : {};
    const errors = this.findErrors(collection, values, id);
    if (errors.length > 0) return reply(409, { errors });
    if (init?.method === 'POST') return reply(200, { id: this.create(collection, values) });
    if (!id) return reply(200, this.list(collection, url.searchParams));
    if (!row) return reply(404);
    if (init?.method === 'DELETE') {
      const uses = this.countUses(collection, id);
      if (uses > 0) return reply(409, { errors: [{ Code: 'in-use', ErrorArgs: [uses] }] });
      table.splice(table.indexOf(row), 1);
    }
    if (init?.method === 'PATCH') {
      Object.assign(row, this.withRelated(collection, values), {
        modifiedon: new Date().toISOString(),
      });
    }
    return reply(200, { value: this.expand(collection, row) });
  };

  private list(collection: string, query: URLSearchParams) {
    const clauses = [...(query.get('$filter') ?? '').matchAll(CLAUSE)];
    const rows = this.tables[collection]
      .map((row) => this.expand(collection, row))
      .filter((row) => clauses.every((clause) => isMatch(row, clause)));
    const [name, direction] = (query.get('$orderby') ?? '').split(' ');
    if (name) {
      rows.sort((a, b) => compare(a[name] ?? '', String(b[name] ?? '')));
      if (direction === 'desc') rows.reverse();
    }
    const skip = Number(query.get('$skip') ?? 0);
    const top = Number(query.get('$top') ?? rows.length);
    return { items: rows.slice(skip, skip + top), count: rows.length };
  }

  private create(collection: string, values: object): string {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const row = { ...this.withRelated(collection, values), id, createdon: now, modifiedon: now };
    (this.tables[collection] ??= []).unshift(row);
    return id;
  }

  /** Creates the new records that were sent along, and points at them. */
  private withRelated(collection: string, values: object): Record<string, unknown> {
    const row = { ...values } as Record<string, unknown>;
    for (const { logicalName, target } of this.lookups(collection)) {
      const related = row[getNavigationName(logicalName)] as Row | null | undefined;
      if (related && !related.id) row[logicalName] = this.create(target, related);
    }
    return row;
  }

  /** Two records of a kind cannot have the same name, so there is something to refuse. */
  private findErrors(collection: string, values: Record<string, unknown>, id?: string): object[] {
    const isTaken = (this.tables[collection] ?? []).some(
      (row) => row.id !== id && row.name !== undefined && row.name === values.name,
    );
    const related = this.lookups(collection).flatMap(({ logicalName, target }) => {
      const draft = values[getNavigationName(logicalName)] as Record<string, unknown> | undefined;
      return draft && !draft.id ? this.findErrors(target, draft) : [];
    });
    if (!isTaken) return related;
    const place = { EntityCollectionSchemaName: collection, AttributeSchemaName: 'name' };
    return [{ Error: 'Navnet er brugt', ...place }, ...related];
  }

  /** How many records have a lookup that points at this one. */
  private countUses(collection: string, id: string): number {
    return Object.entries(this.tables).reduce((count, [other, rows]) => {
      const lookups = this.lookups(other).filter(({ target }) => target === collection);
      const isUse = (row: IRecord) =>
        lookups.some((lookup) => (row as Row)[lookup.logicalName] === id);
      return count + rows.filter(isUse).length;
    }, 0);
  }

  /** The record with its kind, and with the records its lookups point at. */
  private expand(collection: string, record: IRecord): Row {
    const row = this.withKind(collection, record);
    for (const { logicalName, target } of this.lookups(collection)) {
      const related = this.tables[target]?.find(({ id }) => id === row[logicalName]);
      row[getNavigationName(logicalName)] = related && this.withKind(target, related);
    }
    return row;
  }

  private withKind(collection: string, record: IRecord): Row {
    return { ...record, $type: this.model.getByCollection(collection)?.logicalName } as Row;
  }

  private lookups(collection: string): Array<{ logicalName: string; target: string }> {
    const entity = this.model.getByCollection(collection);
    if (!entity) return [];
    return Object.entries(this.model.attributes(entity))
      .map(([key, attribute]) => this.model.field(key, attribute))
      .flatMap(({ logicalName, lookupEntity }) =>
        lookupEntity
          ? [{ logicalName, target: this.model.get(lookupEntity).collectionSchemaName }]
          : [],
      );
  }
}
