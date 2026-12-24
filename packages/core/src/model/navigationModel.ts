import type { EntityDefinition } from '@eavfw/manifest';

import { localize } from './EntityModel';
import type { EntityModel } from './EntityModel';
import { isAllowed } from './roles';
import type { RoleRule } from './roles';

export interface SitemapItem {
  key: string;
  entityName: string;
  /** Null when the item opens the entity's default view. */
  viewName: string | null;
  title: string;
}

export interface SitemapGroup {
  key: string;
  title: string;
  items: SitemapItem[];
}

export interface SitemapModel {
  areas: string[];
  /** The area whose groups are shown. Null when the app has none. */
  area: string | null;
  groups: SitemapGroup[];
}

export interface SitemapOptions {
  /** The area asked for. */
  area?: string | null;
  /** The area shown until now. */
  lastArea?: string | null;
  /** The entity on the page. */
  entityName?: string;
  user: { roles: string[] } | null;
}

/** One line in an entity's `sitemap`. */
interface Place {
  app?: string;
  area?: string;
  group?: string;
  order?: number;
  title?: string;
  viewName?: string;
  roles?: RoleRule;
  locale?: unknown;
}

interface PlacedItem extends SitemapItem {
  area: string;
  group: string;
  order: number;
  roles?: RoleRule;
}

function getPlaces(entity: EntityDefinition): Array<[string, Place]> {
  const sitemap = entity.sitemap as unknown as Place | Record<string, Place> | undefined;
  if (!sitemap) return [];
  const places = 'app' in sitemap ? { main: sitemap as Place } : (sitemap as Record<string, Place>);
  return Object.entries(places).sort(([, a], [, b]) => byNumber(a.order, b.order));
}

/** Sorts what has no number last, and leaves equal ones where they are. */
const byNumber = (a = Infinity, b = Infinity): number => (a === b ? 0 : a - b);

function getTitle(model: EntityModel, entity: EntityDefinition, place: Place): string {
  if (place.title) return place.title;
  const { locale } = place;
  return (
    localize({ locale }, 'pluralName', model.locale) ??
    localize({ locale }, 'displayName', model.locale) ??
    model.title(entity, true)
  );
}

function getGroupTitle(model: EntityModel, place: Place): string {
  const group = place.group ?? '';
  const app = model.manifest.apps?.[place.app ?? ''];
  const groups = (app?.sitemap as { groups?: Record<string, object> } | undefined)?.groups;
  return localize(groups?.[group], 'title', model.locale) ?? group;
}

function getItems(model: EntityModel): PlacedItem[] {
  const singleOrder = (entity: EntityDefinition) =>
    (entity.sitemap as Place | undefined)?.order ?? undefined;
  return [...model.entities]
    .sort((a, b) => byNumber(singleOrder(a), singleOrder(b)))
    .flatMap((entity) =>
      getPlaces(entity).map(([key, place]) => ({
        key: `${entity.logicalName}.${key}`,
        entityName: entity.logicalName,
        viewName: place.viewName ?? null,
        title: getTitle(model, entity, place),
        area: place.area ?? '',
        group: getGroupTitle(model, place),
        order: place.order ?? 0,
        roles: place.roles,
      })),
    );
}

/** An area is hidden when it has rules for roles and the user passes none of them. */
function isAreaVisible(items: PlacedItem[], user: SitemapOptions['user']): boolean {
  const ruled = items.filter((item) => item.roles);
  return ruled.length === 0 || ruled.some((item) => isAllowed(item.roles, user));
}

function compareAreas(a: PlacedItem[], b: PlacedItem[]): number {
  const orders = (items: PlacedItem[]) => items.map((item) => item.order);
  if (Math.max(...orders(a)) < Math.min(...orders(b))) return -1;
  return Math.max(...orders(b)) < Math.min(...orders(a)) ? 1 : 0;
}

function groupBy(items: PlacedItem[], key: 'area' | 'group'): Array<[string, PlacedItem[]]> {
  const groups = new Map<string, PlacedItem[]>();
  for (const item of items) groups.set(item[key], [...(groups.get(item[key]) ?? []), item]);
  return [...groups];
}

/**
 * The area asked for wins. Without one the app stays in the area it is in, unless the entity on the
 * page is only in others.
 */
function pickArea(areas: Array<[string, PlacedItem[]]>, options: SitemapOptions): string | null {
  const { area, lastArea, entityName, user } = options;
  const isShown = (key: string | null | undefined) => areas.some(([name]) => name === key);
  if (area && isShown(area)) return area;
  const homes = areas
    .filter(([, items]) =>
      items.some((item) => item.entityName === entityName && isAllowed(item.roles, user)),
    )
    .map(([key]) => key);
  const candidates = homes.length > 0 ? homes : areas.map(([key]) => key);
  return candidates.find((key) => key === lastArea) ?? candidates[0] ?? null;
}

/** Areas, groups and items as the manifest's sitemap has them, without what the user may not see. */
export function buildNavigation(model: EntityModel, options: SitemapOptions): SitemapModel {
  const { user } = options;
  const areas = groupBy(getItems(model), 'area')
    .filter(([, items]) => isAreaVisible(items, user))
    .sort(([, a], [, b]) => compareAreas(a, b));
  const area = pickArea(areas, options);
  const items = areas.find(([key]) => key === area)?.[1] ?? [];
  const groups = groupBy(
    items.filter((item) => isAllowed(item.roles, user)),
    'group',
  );
  return {
    areas: areas.map(([key]) => key),
    area,
    groups: groups.map(([title, placed]) => ({
      key: title,
      title,
      items: placed
        .sort((a, b) => a.order - b.order)
        .map(({ key, entityName, viewName, title: itemTitle }) => ({
          key,
          entityName,
          viewName,
          title: itemTitle,
        })),
    })),
  };
}
