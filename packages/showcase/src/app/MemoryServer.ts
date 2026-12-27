import { EntityModel, getNavigationName, getPolyStorage, getTypeInfo } from '@eavfw/core';
import type { FieldModel, PolyStorage } from '@eavfw/core';
import type { IRecord, ManifestDefinition } from '@eavfw/manifest';

import {
  compareValues,
  readExpandedNames,
  readValue,
  RefusedFilter,
  toPredicate,
} from './odataFilter';
import type { Row, StrictKind } from './odataFilter';

type Tables = Record<string, IRecord[]>;

const reply = (status: number, body: unknown = {}): Response =>
  new Response(JSON.stringify(body), { status });

/** Answers what core asks for: all the filters it writes, sorting, paging and saving. */
export class MemoryServer {
  private readonly model: EntityModel;

  constructor(
    manifest: ManifestDefinition,
    private readonly tables: Tables,
    private readonly nameIsTaken = 'Navnet er brugt',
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
    if (!id) return this.answerList(collection, url.searchParams);
    if (!row) return reply(404);
    if (init?.method === 'DELETE') {
      const uses = this.countUses(collection, id);
      if (uses > 0) return reply(409, { errors: [{ Code: 'in-use', ErrorArgs: [uses] }] });
      table.splice(table.indexOf(row), 1);
    }
    if (init?.method === 'PATCH') {
      const { own, lists } = this.splitLists(values);
      Object.assign(row, this.withRelated(collection, own), {
        modifiedon: new Date().toISOString(),
      });
      // A database gives a row a new version each time it is saved, whatever was sent.
      if ('rowversion' in row) row.rowversion = crypto.randomUUID();
      this.saveLists(collection, id, lists);
    }
    return reply(200, { value: this.expand(collection, row) });
  };

  private answerList(collection: string, query: URLSearchParams): Response {
    try {
      return reply(200, this.list(collection, query));
    } catch (error) {
      if (error instanceof RefusedFilter) return reply(500);
      throw error;
    }
  }

  private list(collection: string, query: URLSearchParams) {
    const findKind = (path: string) => this.findKind(collection, path.split('/'));
    const isWanted = toPredicate(query.get('$filter') ?? '', findKind);
    const rows = this.tables[collection].filter((row) => isWanted(this.expand(collection, row)));
    const [name, direction] = (query.get('$orderby') ?? '').split(' ');
    if (name) {
      rows.sort((a, b) =>
        compareValues(
          readValue(this.expand(collection, a), name) ?? '',
          String(readValue(this.expand(collection, b), name) ?? ''),
        ),
      );
      if (direction === 'desc') rows.reverse();
    }
    const skip = Number(query.get('$skip') ?? 0);
    const top = Number(query.get('$top') ?? rows.length);
    const items = rows.slice(skip, skip + top).map((row) => this.pickAsked(collection, row, query));
    return { items, count: rows.length };
  }

  /** `customer/id` is the id of what the lookup `customerid` points at. */
  private findKind(collection: string, [name, ...rest]: string[]): StrictKind | undefined {
    if (rest.length > 0) {
      const next = [
        ...[...this.lookups(collection), ...this.betweenTables(collection)].map((lookup) => ({
          name: getNavigationName(lookup.logicalName),
          target: lookup.target,
        })),
        ...this.splitTables(collection),
      ].find((candidate) => candidate.name === name);
      return next && this.findKind(next.target, rest);
    }
    const entity = this.model.getByCollection(collection);
    const field = entity && this.model.findField(entity, name);
    if (name === 'id' || field?.lookupEntity || field?.format === 'id') return 'id';
    return field?.kind === 'choice' ? 'choice' : undefined;
  }

  /** The row with the records beside it that `$expand` names, and no others. */
  private pickAsked(collection: string, row: IRecord, query: URLSearchParams): Row {
    const own = this.withKind(collection, row);
    const asked = readExpandedNames(query.get('$expand') ?? '');
    const isAsked = ([name]: [string, unknown]) => name in own || asked.includes(name);
    return Object.fromEntries(Object.entries(this.expand(collection, row)).filter(isAsked)) as Row;
  }

  private create(collection: string, values: object): string {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const { own, lists } = this.splitLists(values);
    const row = { ...this.withRelated(collection, own), id, createdon: now, modifiedon: now };
    (this.tables[collection] ??= []).unshift(row);
    this.saveLists(collection, id, lists);
    return id;
  }

  /** Rows of other tables are sent as `extras`, and the ids of those to remove as `extras@deleted`. */
  private splitLists(values: object) {
    const isList = ([, value]: [string, unknown]) => Array.isArray(value);
    const entries = Object.entries(values);
    const own = Object.fromEntries(entries.filter((entry) => !isList(entry)));
    return { own, lists: entries.filter(isList) as Array<[string, Array<string | Row>]> };
  }

  private saveLists(collection: string, id: string, lists: Array<[string, Array<string | Row>]>) {
    const ownerId = `${this.model.getByCollection(collection)?.logicalName}id`;
    for (const [key, rows] of lists) {
      const [name, isDeleted] = key.split('@');
      const other = this.model.entities.find(
        ({ collectionSchemaName }) => collectionSchemaName.toLowerCase() === name,
      )?.collectionSchemaName;
      if (!other) continue;
      const table = (this.tables[other] ??= []);
      if (isDeleted) this.tables[other] = table.filter((row) => !rows.includes(row.id));
      else {
        for (const row of rows as Row[]) {
          const saved = table.find((candidate) => candidate.id === row.id);
          if (saved) Object.assign(saved, row);
          else this.create(other, { ...row, [ownerId]: id });
        }
      }
    }
  }

  /** Creates the new records that were sent along, and points at them. */
  private withRelated(collection: string, values: object): Record<string, unknown> {
    const row = { ...values } as Record<string, unknown>;
    for (const { logicalName, target } of this.lookups(collection)) {
      const related = row[getNavigationName(logicalName)] as Row | null | undefined;
      if (related && !related.id) row[logicalName] = this.create(target, related);
    }
    for (const { logicalName, target, kinds } of this.betweenTables(collection)) {
      const id = row[logicalName];
      if (id && !this.has(target, id)) row[logicalName] = this.createBetween(target, kinds, id);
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
    return [{ Error: this.nameIsTaken, ...place }, ...related];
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

  private has(collection: string, id: unknown): boolean {
    return !!this.tables[collection]?.some((row) => row.id === id);
  }

  /** What is sent is the record to point at. It gets a record that points at it. */
  private createBetween(target: string, kinds: FieldModel[], id: unknown): string {
    const kind = kinds.find(({ lookupEntity = '' }) =>
      this.has(this.model.get(lookupEntity).collectionSchemaName, id),
    );
    return this.create(target, kind ? { [kind.logicalName.split('/')[1]]: id } : {});
  }

  /** The record with its kind, and with the records its lookups point at, two steps away. */
  private expand(collection: string, record: IRecord, steps = 2): Row {
    const row = this.withKind(collection, record);
    if (steps === 0) return row;
    for (const { logicalName, target } of this.lookups(collection)) {
      const related = this.tables[target]?.find(({ id }) => id === row[logicalName]);
      row[getNavigationName(logicalName)] = related && this.expand(target, related, steps - 1);
    }
    for (const { logicalName, target } of this.betweenTables(collection)) {
      const between = this.tables[target]?.find(({ id }) => id === row[logicalName]);
      row[getNavigationName(logicalName)] = between && this.expand(target, between, steps - 1);
    }
    for (const { name, target, ownerId } of this.splitTables(collection)) {
      const rows = (this.tables[target] ?? []).filter((row) => (row as Row)[ownerId] === record.id);
      row[name] = rows.map((other) => this.expand(target, other, steps - 1));
    }
    return row;
  }

  /** The lookups that point at several kinds, and are kept in a certain way. */
  private polyLookups(collection: string, storage: PolyStorage): FieldModel[] {
    const entity = this.model.getByCollection(collection);
    if (!entity) return [];
    return Object.entries(this.model.attributes(entity))
      .map(([key, attribute]) => this.model.field(key, attribute))
      .filter(({ targets }) => targets.length > 0)
      .filter(({ attribute }) => getPolyStorage(attribute) === storage);
  }

  private betweenTables(collection: string) {
    return this.polyLookups(collection, 'between').map(({ logicalName, attribute, targets }) => {
      const between = this.model.get(String(getTypeInfo(attribute).props.referenceType));
      return { logicalName, target: between.collectionSchemaName, kinds: targets };
    });
  }

  private splitTables(collection: string) {
    const ownerId = `${this.model.getByCollection(collection)?.logicalName}id`;
    return this.polyLookups(collection, 'split')
      .flatMap(({ targets }) => targets)
      .map(({ logicalName }) => {
        const [name] = logicalName.split('/');
        const target = this.model.get(name.slice(0, -1)).collectionSchemaName;
        return { name, target, ownerId };
      });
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
