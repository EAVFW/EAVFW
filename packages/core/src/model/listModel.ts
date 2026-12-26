import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from './EntityModel';
import { canBeListed, findColumnField } from './columnField';
import { buildExpand, getOwnNames } from './expand';
import { isId } from './isId';
import { isAllowed } from './roles';
import type { FieldModel, ListColumnModel, Settings } from './types';

export interface ListSort {
  logicalName: string;
  descending: boolean;
}

/** The parameters of the address, e.g. `$filter`. Those without a value are left out. */
export type ListQuery = Record<string, string | number | undefined>;

export interface ListQueryOptions {
  /** Has the last word on what the server is asked for, both the rows and their number. */
  refineQuery?: (query: ListQuery) => ListQuery;
  viewName?: string | null;
  filter?: string;
  /** One for each filtered column. */
  columnFilters?: string[];
  search?: string;
  sort?: ListSort;
  page: number;
  /** Null for all of them at once. */
  pageSize: number | null;
}

type User = { roles: string[] } | null;

/** The views a user may see. The first is the default. */
export function getViews(
  entity: EntityDefinition,
  user: User,
): Array<{ key: string; title: string }> {
  return Object.entries(entity.views ?? {})
    .filter(([, view]) => isAllowed(view.roles, user))
    .map(([key, view]) => ({ key, title: view.title ?? key }));
}

/** True when the entity has views and the user may see none of them. */
export const isListHidden = (entity: EntityDefinition, user: User): boolean =>
  Object.keys(entity.views ?? {}).length > 0 && getViews(entity, user).length === 0;

/** The wanted view, or the default one when the user may not see it. Null without views. */
export function pickView(entity: EntityDefinition, user: User, wanted?: string): string | null {
  const keys = getViews(entity, user).map((view) => view.key);
  return keys.find((key) => key === wanted) ?? keys[0] ?? null;
}

const SORT_DIRECTIONS = ['ascending', 'descending'] as const;

export interface ListColumnOptions {
  /** Leave out to use the first view. Null for none. */
  viewName?: string | null;
  user?: User;
  /** See `Preset`. */
  showSystemColumns?: boolean;
}

/**
 * Columns of a view, or every attribute when the entity has no view. Columns the user has no role
 * for are left out, so their values are never asked for.
 */
export function buildListColumns(
  model: EntityModel,
  entity: EntityDefinition,
  options: ListColumnOptions = {},
): ListColumnModel[] {
  const { viewName = Object.keys(entity.views ?? {})[0] ?? null } = options;
  const { user = null, showSystemColumns = false } = options;
  const attributes = model.attributes(entity);
  const view = viewName === null ? undefined : entity.views?.[viewName]?.columns;
  const isShown = (field: FieldModel) => {
    const isSystemColumn = field.attribute.isPrimaryKey || field.attribute.isRowVersion;
    return isSystemColumn ? !view && showSystemColumns : canBeListed(field.kind);
  };
  return Object.keys(view ?? attributes)
    .filter((key) => view?.[key]?.visible !== false && isAllowed(view?.[key]?.roles, user))
    .flatMap((key) => {
      const overrides: Settings = { ...view?.[key] };
      const field = findColumnField(model, entity, key, overrides);
      if (!field || !isShown(field)) return [];
      return {
        key,
        field,
        label: field.label,
        isPrimary: field.attribute.isPrimaryField === true && !field.logicalName.includes('/'),
        icon: ((overrides.iconName ?? field.attribute.iconName) as string | undefined) ?? null,
        defaultSort: SORT_DIRECTIONS.find((direction) => direction === overrides.sorted) ?? null,
      };
    });
}

export const escapeQuotes = (value: string): string => value.replace(/'/g, "''");

/** Quote a value for an OData filter. */
export const quote = (value: string): string => `'${escapeQuotes(value)}'`;

/** Fits no record. */
const NO_ID = '00000000-0000-0000-0000-000000000000';

/** Records without a name are found by their whole id, since an id is not a text on the server. */
export const buildSearchFilter = (field: string, text: string): string =>
  field === 'id' ? `id eq ${isId(text) ? text : NO_ID}` : `contains(${field},${quote(text)})`;

/** All of them must hold. Leaves out what is empty. */
export const joinFilters = (filters: Array<string | undefined>): string | undefined => {
  const parts = filters.filter((f): f is string => !!f).map((f) => f.replace(/^\$filter=/, ''));
  return parts.length > 1 ? parts.map((f) => `(${f})`).join(' and ') : parts[0];
};

export function toQueryString(query: ListQuery): string {
  return Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
}

/** Query strings for the rows and for the total count. */
export function buildListQuery(
  model: EntityModel,
  entity: EntityDefinition,
  columns: ListColumnModel[],
  options: ListQueryOptions,
): { rows: string; count: string } {
  const primary = model.primaryField(entity);
  const search = options.search?.trim();
  const { refineQuery = (query) => query } = options;
  const toText = (query: ListQuery) => toQueryString(refineQuery(query));
  const { viewName = Object.keys(entity.views ?? {})[0] } = options;
  const filter = joinFilters([
    viewName ? entity.views?.[viewName]?.filter : undefined,
    options.filter,
    ...(options.columnFilters ?? []),
    search ? buildSearchFilter(primary, search) : undefined,
  ]);
  const fields = columns.map(({ field }) => field);
  const select = new Set(['id', ...getOwnNames(fields)]);
  return {
    rows: toText({
      $select: [...select].join(','),
      $expand: buildExpand(model, fields),
      $filter: filter,
      $orderby:
        options.sort && `${options.sort.logicalName} ${options.sort.descending ? 'desc' : 'asc'}`,
      $top: options.pageSize ?? undefined,
      $skip: options.pageSize === null ? undefined : options.page * options.pageSize,
    }),
    count: toText({ $select: 'id', $filter: filter, $top: 0, $count: 'true' }),
  };
}
