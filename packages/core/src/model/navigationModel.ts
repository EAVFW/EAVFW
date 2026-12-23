import type { EntityModel } from './EntityModel';

export interface SitemapItem {
  entityName: string;
  title: string;
}

export interface SitemapGroup {
  title: string;
  items: SitemapItem[];
}

/** Group entities the way the manifest's sitemap does. */
export function buildNavigation(model: EntityModel, appName?: string): SitemapGroup[] {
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
