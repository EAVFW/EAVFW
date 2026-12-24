import type { AttributeDefinition, EntityDefinition } from '@eavfw/manifest';

import { EntityModel, getFieldKind, getNavigationName } from './EntityModel';
import { isAllowed } from './roles';
import type { ListColumnModel } from './types';

export interface ListSort {
  logicalName: string;
  descending: boolean;
}

export interface ListQueryOptions {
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
  const isSystemColumn = ({ isPrimaryKey, isRowVersion }: AttributeDefinition) =>
    isPrimaryKey === true || isRowVersion === true;
  return Object.keys(view ?? attributes)
    .filter((key) => attributes[key])
    .filter((key) =>
      isSystemColumn(attributes[key])
        ? !view && showSystemColumns
        : getFieldKind(attributes[key]) !== 'unsupported',
    )
    .filter((key) => view?.[key]?.visible !== false && isAllowed(view?.[key]?.roles, user))
    .map((key) => {
      const attribute = attributes[key];
      const overrides: Record<string, unknown> = view?.[key] ?? {};
      const field = model.field(key, attribute, overrides);
      return {
        key,
        field,
        label: field.label,
        isPrimary: attribute.isPrimaryField === true,
        icon: ((overrides.iconName ?? attribute.iconName) as string | undefined) ?? null,
        defaultSort: SORT_DIRECTIONS.find((direction) => direction === overrides.sorted) ?? null,
      };
    });
}

/** Quote a value for an OData filter. */
export const quote = (value: string): string => `'${value.replace(/'/g, "''")}'`;

export const buildSearchFilter = (field: string, text: string): string =>
  `contains(${field},${quote(text)})`;

/** All of them must hold. Leaves out what is empty. */
export const joinFilters = (filters: Array<string | undefined>): string | undefined => {
  const parts = filters.filter((f): f is string => !!f).map((f) => f.replace(/^\$filter=/, ''));
  return parts.length > 1 ? parts.map((f) => `(${f})`).join(' and ') : parts[0];
};

export function toQueryString(query: Record<string, string | number | undefined>): string {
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
  const { viewName = Object.keys(entity.views ?? {})[0] } = options;
  const filter = joinFilters([
    viewName ? entity.views?.[viewName]?.filter : undefined,
    options.filter,
    ...(options.columnFilters ?? []),
    search ? buildSearchFilter(primary, search) : undefined,
  ]);
  const expand = columns.flatMap(({ field }) => {
    if (!field.lookupEntity) return [];
    const target = model.primaryField(model.get(field.lookupEntity));
    return [`${getNavigationName(field.logicalName)}($select=${target})`];
  });
  const select = new Set(['id', ...columns.map((c) => c.field.logicalName)]);
  return {
    rows: toQueryString({
      $select: [...select].join(','),
      $expand: expand.join(','),
      $filter: filter,
      $orderby:
        options.sort && `${options.sort.logicalName} ${options.sort.descending ? 'desc' : 'asc'}`,
      $top: options.pageSize ?? undefined,
      $skip: options.pageSize === null ? undefined : options.page * options.pageSize,
    }),
    count: toQueryString({ $select: 'id', $filter: filter, $top: 0, $count: 'true' }),
  };
}
