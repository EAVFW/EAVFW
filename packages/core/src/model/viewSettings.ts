import type { EntityDefinition, ViewDefinition } from '@eavfw/manifest';

/** Null when the entity has no such view. */
export const getView = (
  entity: EntityDefinition,
  viewName: string | null | undefined,
): ViewDefinition | null => (viewName && entity.views?.[viewName]) || null;

/** False when the view says so. */
export const canSelect = (entity: EntityDefinition, viewName: string | null): boolean =>
  getView(entity, viewName)?.selection !== false;

/**
 * Records on a page, from `paging` of the view. Null when the view has no pages.
 *
 * @param usual - For a view that does not say.
 */
export function getPageSize(view: ViewDefinition | null, usual: number): number | null {
  const paging = view?.paging;
  if (paging === false) return null;
  if (typeof paging !== 'object') return usual;
  return paging.enabled === false ? null : (paging.pageSize ?? usual);
}
