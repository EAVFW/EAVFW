import type { EntityDefinition } from '@eavfw/manifest';

import { EntityModel, getNavigationName } from './EntityModel';
import type { ListColumnModel, NavigationGroup } from './types';

export interface ListQueryOptions {
  viewName?: string;
  filter?: string;
  search?: string;
  sort?: { logicalName: string; descending: boolean };
  page: number;
  pageSize: number;
}

/**
 * Columns of a view, or every attribute except the key and row version when the
 * entity has no view. That default matches `ModelDrivenGridViewer`.
 */
export function buildListColumns(
  model: EntityModel,
  entity: EntityDefinition,
  viewName = Object.keys(entity.views ?? {})[0],
): ListColumnModel[] {
  const attributes = model.attributes(entity);
  const view = entity.views?.[viewName]?.columns as Record<string, unknown> | undefined;
  return Object.keys(view ?? attributes)
    .filter((key) => attributes[key] && !attributes[key].isPrimaryKey)
    .map((key) => {
      const overrides = (view?.[key] ?? {}) as Record<string, unknown>;
      const field = model.field(key, attributes[key], overrides);
      return { key, field, label: field.label, isPrimary: attributes[key].isPrimaryField === true };
    })
    .filter((column) => column.field.kind !== 'unsupported');
}

/** Quote a value for an OData filter. */
export const quote = (value: string): string => `'${value.replace(/'/g, "''")}'`;

export const buildSearchFilter = (field: string, text: string): string =>
  `contains(${field},${quote(text)})`;

const joinFilters = (filters: Array<string | undefined>): string | undefined => {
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
  const viewName = options.viewName ?? Object.keys(entity.views ?? {})[0];
  const filter = joinFilters([
    entity.views?.[viewName]?.filter,
    options.filter,
    search ? buildSearchFilter(primary, search) : undefined,
  ]);
  const expand = columns
    .filter((c) => c.field.lookupEntity)
    .map((c) => {
      const target = model.primaryField(model.get(c.field.lookupEntity!));
      return `${getNavigationName(c.field.logicalName)}($select=${target})`;
    });
  const select = new Set(['id', ...columns.map((c) => c.field.logicalName)]);
  return {
    rows: toQueryString({
      $select: [...select].join(','),
      $expand: expand.join(','),
      $filter: filter,
      $orderby:
        options.sort && `${options.sort.logicalName} ${options.sort.descending ? 'desc' : 'asc'}`,
      $top: options.pageSize,
      $skip: options.page * options.pageSize,
    }),
    count: toQueryString({ $select: 'id', $filter: filter, $top: 0, $count: 'true' }),
  };
}

/** Group entities the way the manifest's sitemap does. */
export function buildNavigation(model: EntityModel, appName?: string): NavigationGroup[] {
  const groups = new Map<string, Array<{ order: number; entityName: string; title: string }>>();
  for (const entity of model.entities) {
    const sitemap = entity.sitemap as Record<string, unknown> | undefined;
    if (!sitemap) continue;
    const places = ('app' in sitemap ? [sitemap] : Object.values(sitemap)) as Array<
      Record<string, unknown>
    >;
    for (const place of places) {
      if (appName && place.app !== appName) continue;
      const group = String(place.group ?? place.area ?? '');
      const items = groups.get(group) ?? [];
      items.push({
        order: Number(place.order ?? 0),
        entityName: entity.logicalName,
        title: model.title(entity, true),
      });
      groups.set(group, items);
    }
  }
  return [...groups].map(([title, items]) => ({
    title,
    items: items
      .sort((a, b) => a.order - b.order)
      .map(({ entityName, title: itemTitle }) => ({ entityName, title: itemTitle })),
  }));
}
